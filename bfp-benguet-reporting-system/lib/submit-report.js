import axios from 'axios';

// Vercel caps a function request body at 4.5MB, so sending attachments through POST /api/reports
// fails as soon as a report has a couple of phone photos. Files are uploaded straight to Supabase
// Storage via signed URLs instead, and the report itself is posted as small JSON.
//
// If the direct upload can't be used (signing fails, or the storage PUT is refused), this falls
// back to the original multipart submission so small reports still go through exactly as before.

const UPLOAD_TRIES = 4;

// fetch() only throws when the connection itself failed, so that is all that gets retried.
const putToSignedUrl = async (signedUrl, file, tries, attempt = 1) => {
  // Mirrors @supabase/storage-js uploadToSignedUrl for a browser Blob.
  const body = new FormData();
  body.append('cacheControl', '3600');
  body.append('', file);
  let res;
  try {
    res = await fetch(signedUrl, { method: 'PUT', body, headers: { 'x-upsert': 'false' } });
  } catch {
    if (attempt >= tries) {
      throw new Error(`Could not upload "${file.name}". Check your internet connection and try again.`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return putToSignedUrl(signedUrl, file, tries, attempt + 1);
  }
  if (res.ok) return;
  // The earlier try did arrive and only its answer was lost: the file is already stored.
  if (attempt > 1 && (await res.text()).includes('Duplicate')) return;
  throw new Error(`Upload of "${file.name}" failed (${res.status})`);
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // matches lib/storage.js

// The Explanation Report for a late submission must be a PDF (see LateExplanationField).
export const isPdfFile = (file) =>
  !!file
  && (file.type === 'application/pdf' || String(file.name || '').toLowerCase().endsWith('.pdf'))
  && file.size > 0
  && file.size <= MAX_FILE_SIZE;

export async function uploadDirect(files, headers, tries = UPLOAD_TRIES) {
  const { data } = await axios.post(
    '/api/uploads',
    { files: files.map((file) => ({ name: file.name, type: file.type, size: file.size })) },
    { headers }
  );
  await Promise.all(data.uploads.map((upload, index) => putToSignedUrl(upload.signedUrl, files[index], tries)));
  return data.uploads.map((upload) => upload.attachment);
}

// `fields` holds every non-file form field (strings); `files` the File objects to attach;
// `emsFiles` the optional EMS report files, stored with the other attachments but tagged
// kind: 'EMS' so every attachment list can show them under their own heading; `supportingDocs`
// [{ file, docType }] the supporting documents (kind: 'SUPPORTING'); `explanationFiles` the PDF
// Explanation Report for a late submission (kind: 'EXPLANATION').
export async function submitReport({ fields, files, emsFiles = [], supportingDocs = [], explanationFiles = [] }) {
  const headers = { Authorization: `Bearer ${sessionStorage.getItem('token')}` };

  const allFiles = [...files, ...emsFiles, ...supportingDocs.map((doc) => doc.file), ...explanationFiles];
  // A dropped connection can take 20 seconds to notice, so files small enough for the fallback
  // go there at once instead of being retried.
  const fitsFallback = allFiles.reduce((sum, file) => sum + file.size, 0) < 4 * 1024 * 1024;

  let attachments = null;
  try {
    const uploaded = await uploadDirect(allFiles, headers, fitsFallback ? 1 : UPLOAD_TRIES);
    const supportingEnd = files.length + emsFiles.length + supportingDocs.length;
    attachments = uploaded.map((attachment, index) => {
      if (index < files.length) return attachment;
      if (index < files.length + emsFiles.length) return { ...attachment, kind: 'EMS' };
      if (index < supportingEnd) {
        return { ...attachment, kind: 'SUPPORTING', docType: supportingDocs[index - files.length - emsFiles.length].docType };
      }
      return { ...attachment, kind: 'EXPLANATION' };
    });
  } catch (error) {
    // A 4xx from /api/uploads is a real validation error (bad type, too large, too many files) —
    // show it rather than retrying the same files a different way.
    const status = error.response?.status;
    if (status && status < 500) throw error;
    console.warn('Direct upload unavailable, falling back to multipart submit:', error);
  }

  if (attachments) {
    return axios.post('/api/reports', { ...fields, attachments }, { headers });
  }

  const payload = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') payload.append(key, value);
  });
  files.forEach((file) => payload.append('attachments', file));
  emsFiles.forEach((file) => payload.append('emsAttachments', file));
  supportingDocs.forEach((doc) => {
    payload.append('supportingAttachments', doc.file);
    payload.append('supportingDocTypes', doc.docType);
  });
  explanationFiles.forEach((file) => payload.append('explanationAttachments', file));
  try {
    return await axios.post('/api/reports', payload, { headers });
  } catch (error) {
    if (error.response?.status === 413) {
      error.response.data = { error: 'Attachments are too large to upload together. Try fewer or smaller files.' };
    }
    throw error;
  }
}
