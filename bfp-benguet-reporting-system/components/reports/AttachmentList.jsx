'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { FileText, File } from 'lucide-react';

const PdfAnnotator = dynamic(() => import('./PdfAnnotator'), { ssr: false });

const parseAttachments = (attachments) => {
  if (!attachments) return [];
  if (Array.isArray(attachments)) return attachments;
  try {
    return JSON.parse(attachments);
  } catch {
    return [];
  }
};

const isPdf = (attachment) =>
  attachment.type === 'application/pdf' || attachment.name?.toLowerCase().endsWith('.pdf');

// EMS (Emergency Medical Services) reports are stored in the same attachments array, tagged
// kind: 'EMS' by the Spot/Progress/Final forms (see lib/submit-report.js), and listed separately.
const isEmsAttachment = (attachment) => attachment?.kind === 'EMS';
// Supporting documents (lab results, certificates, sketches...) carry their type as docType.
const isSupportingAttachment = (attachment) => attachment?.kind === 'SUPPORTING';
// The signed Explanation Report (PDF) for a late submission.
const isExplanationAttachment = (attachment) => attachment?.kind === 'EXPLANATION';

export default function AttachmentList({ attachments, reportId, canAnnotate = false, className = '' }) {
  const [openAttachment, setOpenAttachment] = useState(null);
  const files = parseAttachments(attachments);

  if (!files.length) return null;

  const mainFiles = files.filter(
    (attachment) => !isEmsAttachment(attachment) && !isSupportingAttachment(attachment) && !isExplanationAttachment(attachment)
  );
  const explanationFiles = files.filter(isExplanationAttachment);
  const emsFiles = files.filter(isEmsAttachment);
  const supportingFiles = files.filter(isSupportingAttachment);

  return (
    <>
      <div className={`space-y-3 ${className}`}>
        {mainFiles.length > 0 && renderFiles(mainFiles)}
        {explanationFiles.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300">Explanation Report (late submission)</p>
            {renderFiles(explanationFiles)}
          </div>
        )}
        {emsFiles.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-bfp-red">EMS Report</p>
            {renderFiles(emsFiles)}
          </div>
        )}
        {supportingFiles.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">Supporting Documents</p>
            {renderFiles(supportingFiles, true)}
          </div>
        )}
      </div>

      {openAttachment && (
        <PdfAnnotator
          attachmentUrl={openAttachment.url}
          attachmentName={openAttachment.name}
          reportId={reportId}
          canAnnotate={canAnnotate}
          onClose={() => setOpenAttachment(null)}
        />
      )}
    </>
  );

  function renderFiles(list, showDocType = false) {
    return (
      <ul className="space-y-2 text-sm">
        {list.map((attachment) => (
          <li key={attachment.url}>
            {isPdf(attachment) ? (
              <button
                type="button"
                onClick={() => setOpenAttachment(attachment)}
                title={attachment.name}
                className="btn btn-secondary inline-flex max-w-[12rem] items-center gap-1.5 px-2.5 py-1.5 text-xs"
              >
                <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{showDocType && attachment.docType ? `${attachment.docType}: ` : ''}{attachment.name}</span>
              </button>
            ) : (
              <a
                href={attachment.url}
                target="_blank"
                rel="noreferrer"
                title={attachment.name}
                className="btn btn-secondary inline-flex max-w-[12rem] items-center gap-1.5 px-2.5 py-1.5 text-xs no-underline"
              >
                <File className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{showDocType && attachment.docType ? `${attachment.docType}: ` : ''}{attachment.name}</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    );
  }
}
