'use client';

import { useRef, useState } from 'react';
import { hasInvalidAttachments } from '../components/reports/AttachmentInput';
import { useEffectiveUser } from './useEffectiveUser';
import { submitReport, isPdfFile } from '../lib/submit-report';

const scrollTo = (ref) => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

/**
 * State and submit flow shared by the municipal report forms (Spot, Progress, Final, MDFIR):
 * attachments, the optional EMS report and supporting documents, the late-submission Explanation
 * Report, the recipient, and the success / missing-attachment dialogs. Each form keeps only its
 * own fields and checks, and renders this state with <ReportFormShell>.
 */
export function useReportSubmission() {
  const { user, getEffectiveUser } = useEffectiveUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submittedReport, setSubmittedReport] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAttachmentWarning, setShowAttachmentWarning] = useState(false);
  const [attachmentWarningKind, setAttachmentWarningKind] = useState('missing');
  const [attachmentHighlight, setAttachmentHighlight] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const attachmentInputRef = useRef(null);
  // Optional EMS (Emergency Medical Services) report: left empty when there was no EMS response.
  const [emsFiles, setEmsFiles] = useState([]);
  const [emsHighlight, setEmsHighlight] = useState(false);
  const emsInputRef = useRef(null);
  const [recipientRole, setRecipientRole] = useState('MUNICIPAL_CHIEF_IIS');
  const [supportingDocs, setSupportingDocs] = useState([]);
  // The signed Explanation Report (PDF), required when the report is past its deadline.
  const [explanationFile, setExplanationFile] = useState(null);
  const [explanationHighlight, setExplanationHighlight] = useState(false);
  const explanationRef = useRef(null);

  const warnAttachments = (kind) => {
    setAttachmentWarningKind(kind);
    setShowAttachmentWarning(true);
    setAttachmentHighlight(true);
  };

  /** Checks the attached files; shows the problem and returns false when one must be fixed first. */
  const checkFiles = ({ isLate = false } = {}) => {
    if (!attachments.length) {
      warnAttachments('missing');
      return false;
    }
    if (hasInvalidAttachments(attachments)) {
      warnAttachments('invalid');
      return false;
    }
    if (hasInvalidAttachments(supportingDocs.map((doc) => doc.file))) {
      setError('One or more supporting documents are too large or an unsupported type. Remove or replace them before submitting.');
      return false;
    }
    if (hasInvalidAttachments(emsFiles)) {
      setError('One or more EMS report files are too large or an unsupported type. Remove or replace them before submitting.');
      setEmsHighlight(true);
      scrollTo(emsInputRef);
      return false;
    }
    if (isLate && !isPdfFile(explanationFile)) {
      setError('This report is late. Attach your Explanation Report as a PDF file (up to 10 MB) before submitting.');
      setExplanationHighlight(true);
      scrollTo(explanationRef);
      return false;
    }
    return true;
  };

  /**
   * Submits the report with every attached file. `fields(effectiveUser)` returns the report's
   * own fields; the recipient and the municipality are added here.
   */
  const submit = async ({ fields, isLate = false, successMessage, failureMessage = 'Failed to submit report.' }) => {
    setLoading(true);
    setError('');
    try {
      const effectiveUser = await getEffectiveUser();
      if (!effectiveUser) throw new Error('Not authenticated. Please sign in again.');
      const response = await submitReport({
        fields: {
          municipalityId: String(effectiveUser.municipalityId),
          ...fields,
          passedToRole: recipientRole,
        },
        files: attachments,
        emsFiles,
        supportingDocs,
        explanationFiles: isLate && explanationFile ? [explanationFile] : [],
      });
      setSubmittedReport(response.data.report);
      setSuccess(successMessage);
      setShowSuccessModal(true);
    } catch (err) {
      setError(err.response?.data?.error || failureMessage);
    } finally {
      setLoading(false);
    }
  };

  /** Shows an error at the top of the form and scrolls up to it. */
  const fail = (message, { scroll = false } = {}) => {
    setError(message);
    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return {
    user,
    loading,
    error,
    success,
    submittedReport,
    showSuccessModal,
    showAttachmentWarning,
    attachmentWarningKind,
    attachmentHighlight,
    attachments,
    attachmentInputRef,
    emsFiles,
    emsHighlight,
    emsInputRef,
    recipientRole,
    setRecipientRole,
    supportingDocs,
    setSupportingDocs,
    explanationFile,
    explanationHighlight,
    explanationRef,
    setAttachments: (files) => {
      setAttachments(files);
      setAttachmentHighlight(false);
    },
    setEmsFiles: (files) => {
      setEmsFiles(files);
      setEmsHighlight(false);
    },
    setExplanationFile: (file) => {
      setExplanationFile(file);
      setExplanationHighlight(false);
    },
    goToAttachments: () => {
      setShowAttachmentWarning(false);
      scrollTo(attachmentInputRef);
      attachmentInputRef.current?.focus();
    },
    checkFiles,
    submit,
    fail,
  };
}
