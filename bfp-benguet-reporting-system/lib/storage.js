import { createClient } from '@supabase/supabase-js';

// Created lazily on first actual use, not at module load — Next.js's build imports route modules
// to collect page data, and constructing the client eagerly threw "supabaseUrl is required"
// during the build whenever the env vars weren't available at build time (same class of issue as
// the JWT_SECRET fail-fast check; see lib/auth.js).
let _supabase = null;
function getSupabaseClient() {
  if (!_supabase) {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required but not set.');
    }
    _supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return _supabase;
}

const BUCKET = 'report-attachments';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB — matches the bucket's own configured limit
const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic',
  'application/pdf',
];

const sanitizeFileName = (fileName) =>
  fileName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_');

const UPLOAD_RETRY_ATTEMPTS = 3;
const UPLOAD_RETRY_DELAY_MS = 500;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Supabase's JS client wraps a plain network failure (DNS hiccup, dropped connection, etc.) in a
// StorageUnknownError with no HTTP status — unlike a real API error (bad mimetype, conflict),
// which always has one. Only the former is worth retrying; retrying a genuine API error just
// re-fails the same way.
const isRetryableUploadError = (error) => error && error.status === undefined;

async function uploadWithRetry(supabase, storedName, buffer, contentType) {
  let lastError;
  for (let attempt = 1; attempt <= UPLOAD_RETRY_ATTEMPTS; attempt += 1) {
    const { error } = await supabase.storage.from(BUCKET).upload(storedName, buffer, {
      contentType,
      upsert: false,
    });
    if (!error) return;
    lastError = error;
    if (!isRetryableUploadError(error) || attempt === UPLOAD_RETRY_ATTEMPTS) break;
    await sleep(UPLOAD_RETRY_DELAY_MS * attempt);
  }
  throw lastError;
}

// Same retry rule for asking Storage for a signed upload URL: a dropped connection here used to
// fail the whole submission with "Could not prepare upload ...: fetch failed".
async function signedUploadUrlWithRetry(supabase, storedName) {
  let result;
  for (let attempt = 1; attempt <= UPLOAD_RETRY_ATTEMPTS; attempt += 1) {
    result = await supabase.storage.from(BUCKET).createSignedUploadUrl(storedName);
    if (!result.error || !isRetryableUploadError(result.error) || attempt === UPLOAD_RETRY_ATTEMPTS) break;
    console.warn(`[storage] signed upload URL attempt ${attempt} failed (${result.error.message}); retrying`);
    await sleep(UPLOAD_RETRY_DELAY_MS * attempt);
  }
  return result;
}

// Validates files by their declared name/type/size — shared by the server-side upload below and
// the signed direct-upload flow (createSignedUploads), where the bytes never pass through us.
function assertValidAttachments(files) {
  const oversized = files.find((file) => file.size > MAX_FILE_SIZE);
  if (oversized) {
    throw new Error(`"${oversized.name}" exceeds the 10MB attachment size limit.`);
  }

  const disallowed = files.find((file) => !ALLOWED_MIME_TYPES.includes(file.type));
  if (disallowed) {
    throw new Error(`"${disallowed.name}" has an unsupported file type. Only images and PDFs are allowed.`);
  }
}

const MAX_FILES_PER_REPORT = 20;

const storedNameFor = (folder, fileName) =>
  `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}-${sanitizeFileName(fileName)}`;

// Vercel rejects any function request body over 4.5MB, so files can't reliably go through our API
// (two phone photos are already over it). Instead the browser asks for one signed upload URL per
// file and PUTs the bytes straight to Supabase Storage; the report is then submitted as JSON
// carrying the resulting public URLs (validated by isStoredAttachmentUrl in POST /api/reports).
export async function createSignedUploads(files, folder) {
  if (!Array.isArray(files) || !files.length) {
    throw new Error('No files to upload.');
  }
  if (files.length > MAX_FILES_PER_REPORT) {
    throw new Error(`You can attach at most ${MAX_FILES_PER_REPORT} files.`);
  }
  const normalized = files.map((file) => ({
    name: String(file?.name || 'file').slice(0, 200),
    type: String(file?.type || ''),
    size: Number(file?.size) || 0,
  }));
  assertValidAttachments(normalized);

  const supabase = getSupabaseClient();
  return Promise.all(
    normalized.map(async (file) => {
      const storedName = storedNameFor(folder, file.name);
      const { data, error } = await signedUploadUrlWithRetry(supabase, storedName);
      if (error) throw new Error(`Could not prepare upload for "${file.name}": ${error.message}`);
      const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(storedName);
      return {
        signedUrl: data.signedUrl,
        attachment: { name: file.name, type: file.type, size: file.size, url: publicData.publicUrl },
      };
    })
  );
}

// Uploads to Supabase Storage instead of local disk — Render's filesystem is ephemeral and wipes
// on every deploy/restart, which was silently deleting every previously-uploaded attachment.
export async function saveAttachments(files, folder) {
  const validFiles = files.filter((file) => file && file.size > 0);
  if (!validFiles.length) return [];

  if (validFiles.length > MAX_FILES_PER_REPORT) {
    throw new Error(`You can attach at most ${MAX_FILES_PER_REPORT} files.`);
  }
  assertValidAttachments(validFiles);

  const supabase = getSupabaseClient();

  return Promise.all(
    validFiles.map(async (file) => {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const storedName = storedNameFor(folder, file.name);

      try {
        await uploadWithRetry(supabase, storedName, buffer, file.type || 'application/octet-stream');
      } catch (error) {
        throw new Error(`Failed to upload "${file.name}": ${error.message}`);
      }

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(storedName);

      return {
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        url: data.publicUrl,
      };
    })
  );
}

// Whether `url` is a public URL of a file in our own attachments bucket (i.e. something
// saveAttachments could have produced) rather than an arbitrary client-supplied link.
export function isStoredAttachmentUrl(url) {
  if (typeof url !== 'string' || !process.env.SUPABASE_URL) return false;
  let base = process.env.SUPABASE_URL;
  while (base.endsWith('/')) base = base.slice(0, -1);
  const prefix = `${base}/storage/v1/object/public/${BUCKET}/`;
  return url.startsWith(prefix) && !url.slice(prefix.length).includes('..');
}

// Best-effort cleanup of the physical files backing a report's attachments — used when a report
// is deleted. Attachment objects only carry the public URL (not the storage path), so the path
// is recovered from it; a failure here is logged but never blocks the caller, since a stray file
// left in the bucket is far less harmful than failing to delete the report record itself.
export async function deleteAttachments(attachments) {
  const paths = (attachments || [])
    .map((attachment) => attachment?.url?.split(`/${BUCKET}/`)[1])
    .filter(Boolean);

  if (!paths.length) return;

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.storage.from(BUCKET).remove(paths);
    if (error) console.error('Failed to delete attachment files:', error);
  } catch (error) {
    console.error('Failed to delete attachment files:', error);
  }
}
