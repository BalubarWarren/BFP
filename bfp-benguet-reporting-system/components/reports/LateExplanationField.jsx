'use client';

import { forwardRef } from 'react';
import { AlertTriangle, FileText, X } from 'lucide-react';
import { describeLate } from '../../lib/report-timeliness';
import { isPdfFile } from '../../lib/submit-report';

// Shown on the Spot/Progress/Final forms once the report is past its deadline: the Explanation
// Report for the late submission, a signed PDF letter. Required by POST /api/reports (code
// LATE_EXPLANATION_REQUIRED); it's stored with the report's attachments as kind: 'EXPLANATION'.
const LateExplanationField = forwardRef(function LateExplanationField({ deadline, file, onChange, highlight = false }, ref) {
  if (!deadline) return null;
  const invalid = file && !isPdfFile(file);
  return (
    <div
      ref={ref}
      id="late-explanation"
      className={`scroll-mt-20 rounded-lg border bg-red-50 p-4 sm:p-5 dark:bg-red-500/10 ${
        highlight ? 'border-red-500 ring-2 ring-red-300' : 'border-red-300 dark:border-red-500/40'
      }`}
    >
      <p className="flex items-center gap-2 font-semibold text-red-800 dark:text-red-200">
        <AlertTriangle className="h-5 w-5" /> This report is delayed by {describeLate(Date.now() - new Date(deadline).getTime())}
      </p>
      <p className="mt-1 text-sm text-red-700 dark:text-red-300">
        It was due {new Date(deadline).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}. Attach your
        signed Explanation Report (explanation letter for the late submission) as a PDF file. Reviewers will see it with
        the report.
      </p>
      <label className="form-label mt-3" htmlFor="late-explanation-file">
        Explanation Report (PDF) <span className="text-bfp-red">*</span>
      </label>
      {file ? (
        <div className={`flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm dark:bg-gray-900 ${invalid ? 'border-red-500' : 'border-gray-200'}`}>
          <FileText className="h-4 w-4 flex-shrink-0 text-gray-500" />
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <button type="button" onClick={() => onChange(null)} className="text-gray-400 hover:text-red-600" aria-label="Remove file">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <input
          id="late-explanation-file"
          type="file"
          accept="application/pdf,.pdf"
          className="form-input bg-white"
          onChange={(e) => onChange(e.target.files?.[0] || null)}
        />
      )}
      {invalid && <p className="mt-1 text-xs font-semibold text-red-700">Only a PDF file (up to 10 MB) can be attached here.</p>}
    </div>
  );
});

export default LateExplanationField;
