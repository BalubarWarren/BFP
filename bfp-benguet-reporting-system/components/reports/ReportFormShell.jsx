'use client';

import { useRouter } from 'next/navigation';
import { HeartPulse, Send } from 'lucide-react';
import AttachmentInput from './AttachmentInput';
import AttachmentWarningModal from './AttachmentWarningModal';
import FieldIcon from './FieldIcon';
import LateExplanationField from './LateExplanationField';
import RecipientSelect from './RecipientSelect';
import SubmitSuccessModal from './SubmitSuccessModal';
import SupportingDocsInput from './SupportingDocsInput';
import BackButton from '../common/BackButton';
import PageHeader from '../common/PageHeader';

const filesFrom = (e) => Array.from(e.target.files || []);

/** A white card with an icon heading: one section of a report form. */
export function FormSection({ icon: Icon, title, children }) {
  return (
    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-gray-900 mb-4">
        <Icon className="w-5 h-5" /> {title}
      </h2>
      {children}
    </div>
  );
}

/**
 * The layout shared by the municipal report forms. The form's own sections go in `children`
 * (before "Submit To") and `afterRecipient`; this adds the recipient, the attachment inputs,
 * the late Explanation Report, the Submit/Cancel buttons and the result dialogs.
 * `report` is the state from useReportSubmission().
 */
export default function ReportFormShell({
  report,
  icon,
  title,
  description,
  submitLabel,
  onSubmit,
  children,
  afterRecipient = null,
  withEms = true,
  withSupportingDocs = true,
  recipientWithIcon = false,
  isLate = false,
  deadline = null,
  lateFieldFirst = true,
}) {
  const router = useRouter();

  const lateField = isLate && (
    <LateExplanationField
      ref={report.explanationRef}
      deadline={deadline}
      file={report.explanationFile}
      highlight={report.explanationHighlight}
      onChange={report.setExplanationFile}
    />
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <BackButton className="mb-3" />
        <PageHeader icon={icon} eyebrow="Investigation Report" title={title} description={description} border={false} />
      </div>

      {report.error && <div role="alert" className="alert alert-error mb-4">{report.error}</div>}
      {report.success && <div className="alert alert-success mb-4">{report.success}</div>}

      <form onSubmit={onSubmit} className="space-y-6">
        {/* At the top, not by the Submit button, on the investigation forms: a late report needs
            this Explanation Report before it can be submitted, and investigators missed it there. */}
        {lateFieldFirst && lateField}

        {children}

        <FormSection icon={Send} title="Submit To">
          <div>
            <label className="form-label" htmlFor="report-recipient">Recipient</label>
            {recipientWithIcon ? (
              <div className="form-field-icon-wrap max-w-xs">
                <FieldIcon src="/icons/recipient.svg" />
                <RecipientSelect id="report-recipient" value={report.recipientRole} onChange={report.setRecipientRole} className="form-select-icon" />
              </div>
            ) : (
              <RecipientSelect id="report-recipient" value={report.recipientRole} onChange={report.setRecipientRole} />
            )}
          </div>
        </FormSection>

        {afterRecipient}

        <AttachmentInput
          ref={report.attachmentInputRef}
          files={report.attachments}
          onChange={(e) => report.setAttachments(filesFrom(e))}
          highlight={report.attachmentHighlight}
        />

        {withEms && (
          <AttachmentInput
            ref={report.emsInputRef}
            files={report.emsFiles}
            onChange={(e) => report.setEmsFiles(filesFrom(e))}
            highlight={report.emsHighlight}
            icon={HeartPulse}
            title="EMS Report (optional)"
            label="Attach EMS Report"
            description="Attach the Emergency Medical Services report if EMS responded to this incident. Leave this blank if it isn't needed."
          />
        )}

        {withSupportingDocs && <SupportingDocsInput docs={report.supportingDocs} onChange={report.setSupportingDocs} />}

        {!lateFieldFirst && lateField}

        <div className="flex gap-3 flex-wrap">
          <button type="submit" disabled={report.loading} className="btn btn-primary px-8">
            {report.loading ? 'Submitting…' : submitLabel}
          </button>
          <button type="button" onClick={() => router.back()} className="btn btn-secondary px-6">
            Cancel
          </button>
        </div>
      </form>

      {report.showSuccessModal && (
        <SubmitSuccessModal message={report.success} onConfirm={() => router.push('/municipal')} report={report.submittedReport} />
      )}

      {report.showAttachmentWarning && (
        <AttachmentWarningModal
          onConfirm={report.goToAttachments}
          title={report.attachmentWarningKind === 'invalid' ? 'Invalid Attachment' : undefined}
          message={
            report.attachmentWarningKind === 'invalid'
              ? 'One or more attached files are too large or an unsupported type. Remove or replace them before submitting.'
              : undefined
          }
        />
      )}
    </div>
  );
}
