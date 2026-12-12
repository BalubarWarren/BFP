// The steps of submitting a report (POST /api/reports): reading the request, validating it,
// checking the case it continues, routing it to a reviewer, storing its files and recording it.
// A step that refuses the submission throws a SubmissionError, which the route returns as JSON.
import prisma from './prisma';
import { getSubmissionDeadline } from './report-timeliness';
import { ROLES, REPORT_STATUS, REPORT_TYPES, NOTIFICATION_TYPES, MAX_REPORT_ATTACHMENTS, attachmentKindFields, isMainAttachment, ASSIGNABLE_REPORT_TYPES, DIRECTIVE_KINDS, DIRECTIVE_STATUS } from './constants';
import { createIncidentWithReference } from './incident-reference';
import { saveAttachments, isStoredAttachmentUrl } from './storage';
import { notifyReportRecipients } from './report-notifications';
import { MUNICIPAL_REVIEWER_ROLES, PROVINCIAL_REVIEWER_ROLES } from './report-access';
import { checkReportContent, checkReportFields } from './validation';

const MAX_ATTACHMENTS = MAX_REPORT_ATTACHMENTS;

const INVESTIGATION_REPORT_TYPES = ['MDFIR', 'SPOT_INVESTIGATION', 'PROGRESS_INVESTIGATION', 'FINAL_INVESTIGATION'];
// Spot/Progress/Final have deadlines; Progress and Final continue a Spot report's case.
const DEADLINE_REPORT_TYPES = ['SPOT_INVESTIGATION', 'PROGRESS_INVESTIGATION', 'FINAL_INVESTIGATION'];
const FOLLOW_UP_REPORT_TYPES = ['PROGRESS_INVESTIGATION', 'FINAL_INVESTIGATION'];

// Roles that may submit reports, and those limited to their own municipality.
export const SUBMITTER_ROLES = [ROLES.INVESTIGATOR, ROLES.MUNICIPAL_CHIEF_IIS, ROLES.MUNICIPAL_CHIEF_OPERATION, ROLES.MUNICIPAL_FIRE_MARSHAL, ROLES.PROVINCIAL_CHIEF_IIS, ROLES.MARSHAL];
const MUNICIPAL_SUBMITTER_ROLES = [ROLES.INVESTIGATOR, ROLES.MUNICIPAL_CHIEF_IIS, ROLES.MUNICIPAL_CHIEF_OPERATION, ROLES.MUNICIPAL_FIRE_MARSHAL];

/** A refused submission: returned to the client as `{ error, ...extra }` with `status`. */
export class SubmissionError extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const isFollowUpReport = (reportType) => FOLLOW_UP_REPORT_TYPES.includes(reportType);

export const parseJsonField = (value, fallback = {}) => {
  if (!value) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

// A casualty count from the Spot/Final form: a whole number 0..9999, or null when not given.
export const toCasualtyCount = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 9999 ? n : null;
};

const isPdf = (file) => file?.type === 'application/pdf' || String(file?.name || '').toLowerCase().endsWith('.pdf');
const trimmedText = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) || null : null);

/**
 * The files of a multipart submission, by role. They are only uploaded once every other check
 * has passed, so a rejected submission doesn't leave orphaned files behind in storage.
 */
export function collectUploads(formData) {
  if (!formData) return { main: [], ems: [], supporting: [], supportingDocTypes: [], explanation: [] };
  const realFiles = (field) => formData.getAll(field).filter((file) => file && typeof file === 'object' && file.size > 0);
  return {
    main: realFiles('attachments'),
    // Optional EMS (Emergency Medical Services) report files — kept in the same attachments
    // array, tagged kind: 'EMS' (see components/reports/AttachmentList.jsx).
    ems: realFiles('emsAttachments'),
    // Supporting documents (lab results, certificates...), each with its docType in the same order.
    supporting: realFiles('supportingAttachments'),
    supportingDocTypes: formData.getAll('supportingDocTypes').map(String),
    // The signed Explanation Report (PDF) for a late submission.
    explanation: realFiles('explanationAttachments'),
  };
}

/**
 * Attachments of a JSON submission: files the browser already uploaded straight to storage
 * (see lib/submit-report.js). Only ones pointing at our own bucket are accepted, since reviewers
 * open these URLs as links (a `javascript:` or phishing URL would be one click away for them).
 */
export function parseUploadedAttachments(value) {
  const attachments = parseJsonField(value, []);
  if (
    !Array.isArray(attachments) ||
    attachments.length > MAX_ATTACHMENTS ||
    !attachments.every((attachment) => isStoredAttachmentUrl(attachment?.url))
  ) {
    throw new SubmissionError('Invalid attachment');
  }
  return attachments.map((attachment) => ({
    name: String(attachment.name || 'attachment').slice(0, 200),
    type: String(attachment.type || 'application/octet-stream'),
    size: Number(attachment.size) || 0,
    url: attachment.url,
    ...attachmentKindFields(attachment),
  }));
}

/** The required fields, report type, plain-text content and casualty counts. */
export function validateReportInput(body, parsedContent) {
  const { reportType, municipalityId, reportDate, category, subCategory, respondingUnits, respondingOfficer, reportingOfficerRank, stationCommanderName } = body;
  if (!reportType || !municipalityId || !reportDate) throw new SubmissionError('Missing required fields');
  if (!Object.values(REPORT_TYPES).includes(reportType)) throw new SubmissionError('Invalid report type');

  // Report text is plain text: no markup, script or SQL-injection strings, and a length cap
  // (lib/validation.js). Refused here, before anything is stored or uploaded.
  const textError =
    checkReportContent(parsedContent) ||
    checkReportFields({ category, subCategory, respondingUnits, respondingOfficer, reportingOfficerRank, stationCommanderName });
  if (textError) throw new SubmissionError(textError);

  // Refused rather than saved as 0.
  const casualtyCounts = [parsedContent.casualtiesInjured, parsedContent.casualtiesFatalities];
  if (casualtyCounts.some((count) => ![undefined, null, ''].includes(count) && toCasualtyCount(count) === null)) {
    throw new SubmissionError('Casualty counts must be whole numbers');
  }
  if (Number.isNaN(Number.parseInt(municipalityId)) || Number.isNaN(new Date(reportDate).getTime())) {
    throw new SubmissionError('Invalid municipality or report date');
  }
}

/** A client-supplied incidentId must belong to the same municipality, so a report can't be filed under another municipality's case. */
export async function checkIncidentMunicipality(incidentId, municipalityId) {
  if (!incidentId) return;
  const incident = await prisma.incident.findUnique({ where: { id: incidentId }, select: { municipalityId: true } });
  if (!incident || incident.municipalityId !== municipalityId) {
    throw new SubmissionError('Invalid incident for this municipality');
  }
}

/**
 * Progress and Final reports continue a case opened by a Spot report, so they must be linked to
 * its incident, the case must still be open, and the earlier reports must have final approval.
 */
export async function checkFollowUpCase(reportType, incidentId) {
  if (!isFollowUpReport(reportType)) return;
  if (!incidentId) throw new SubmissionError('Select the case (from its Spot report) this report continues.');

  const existingFinal = await prisma.report.findFirst({
    where: { incidentId, reportType: 'FINAL_INVESTIGATION', status: { not: REPORT_STATUS.DRAFT } },
    select: { id: true },
  });
  if (existingFinal) {
    throw new SubmissionError('A Final Investigation Report has already been filed for this case, so it is closed.');
  }
  // The case must have started with a Spot report that cleared final approval — the same point
  // the "Start Progress/Final Report" button appears — so a follow-up can never be filed under an
  // incident with no (or an unapproved) Spot report.
  const approvedSpot = await prisma.report.findFirst({
    where: { incidentId, reportType: 'SPOT_INVESTIGATION', status: REPORT_STATUS.APPROVED, passedToId: null },
    select: { id: true },
  });
  if (!approvedSpot) {
    throw new SubmissionError("This case's Spot report hasn't received final approval yet, so it can't be continued.");
  }
  // One Progress report per case, and the Final report follows it: Final is filed from the
  // Progress report once that's fully approved (or straight from the Spot report if the case
  // skipped Progress).
  const progressReports = await prisma.report.findMany({
    where: { incidentId, reportType: 'PROGRESS_INVESTIGATION', status: { not: REPORT_STATUS.DRAFT } },
    select: { id: true, status: true, passedToId: true },
  });
  if (reportType === 'PROGRESS_INVESTIGATION' && progressReports.length) {
    throw new SubmissionError('A Progress report was already filed for this case. Continue from it with the Final report.');
  }
  const pendingProgress = progressReports.find((r) => !(r.status === REPORT_STATUS.APPROVED && !r.passedToId));
  if (reportType === 'FINAL_INVESTIGATION' && pendingProgress) {
    throw new SubmissionError("This case's Progress report needs final approval before the Final report can be filed.");
  }
}

/**
 * Submitted after its deadline (lib/report-timeliness.js): the investigator must attach the
 * Explanation Report the BFP requires — a signed letter, as a PDF — which travels with the
 * report's attachments (kind: 'EXPLANATION') to every reviewer. Marks parsedContent as late.
 */
export async function checkLateSubmission({ reportType, reportDate, incidentId, parsedContent, attachments, explanationUploads }) {
  if (!DEADLINE_REPORT_TYPES.includes(reportType)) return;
  const deadline = getSubmissionDeadline(reportType, {
    incident: {
      dateOfIncident: parsedContent.dateOfIncident || reportDate,
      timeOfIncident: parsedContent.timeOfIncident || null,
    },
    caseReports: isFollowUpReport(reportType)
      ? await prisma.report.findMany({
          where: { incidentId },
          select: { reportType: true, status: true, passedToId: true, reviewedAt: true },
        })
      : [],
  });
  const hasExplanationPdf =
    attachments.some((attachment) => attachment.kind === 'EXPLANATION' && isPdf(attachment)) || explanationUploads.some(isPdf);
  // Typed explanations are no longer accepted: the Explanation Report is the PDF letter.
  delete parsedContent.lateExplanation;
  if (!deadline || new Date() <= deadline) return;
  if (!hasExplanationPdf) {
    throw new SubmissionError(
      `This report is past its deadline (${deadline.toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}). Attach your Explanation Report (PDF) for the late submission before submitting.`,
      400,
      { code: 'LATE_EXPLANATION_REQUIRED', deadline },
    );
  }
  parsedContent.submittedLate = true;
}

/** The investigation report itself is required; the optional EMS report doesn't count. */
export function checkHasMainAttachment(attachments, mainUploads) {
  if (!attachments.some((attachment) => isMainAttachment(attachment)) && !mainUploads.length) {
    throw new SubmissionError('At least one attachment is required.');
  }
}

/** Municipal roles can only submit for their own municipality. */
export function checkOwnMunicipality(user, municipalityId) {
  if (MUNICIPAL_SUBMITTER_ROLES.includes(user.role) && user.municipalityId !== municipalityId) {
    throw new SubmissionError('Forbidden', 403);
  }
}

// `excludeUserId` keeps a reviewer-tier submitter (Chief IIS, Fire Marshal, etc.) from ever being
// resolved as their own report's recipient — without it, a municipality with only one holder of a
// role could route a report straight back to whoever just submitted it.
const resolveRecipientByRole = async (role, municipalityId, excludeUserId) => {
  const notSelf = excludeUserId ? { id: { not: excludeUserId } } : {};
  if (MUNICIPAL_REVIEWER_ROLES.includes(role)) {
    return prisma.user.findFirst({ where: { role, municipalityId, isActive: true, ...notSelf } });
  }
  if (role === ROLES.PROVINCIAL_CHIEF_IIS || role === ROLES.MARSHAL || role === ROLES.CHIEF_INVESTIGATOR_IIS) {
    return prisma.user.findFirst({ where: { role, isActive: true, ...notSelf } });
  }
  return null;
};

const canReceiveRoleInMunicipality = (user, reportMunicipalityId) =>
  PROVINCIAL_REVIEWER_ROLES.includes(user.role) || user.municipalityId === reportMunicipalityId;

/**
 * The report's recipient. It is always resolved server-side from a role — a raw client-supplied
 * passedToId is never trusted, since nothing would otherwise stop a reviewer-tier submitter (Chief
 * IIS, Fire Marshal, etc.) from routing a report straight to their own account and self-approving
 * it via /approve. Investigators' reports go to the Municipal Chief IIS unless another role is asked.
 */
export async function resolveRecipient(user, requestedRole, municipalityId) {
  const targetRole = requestedRole || (user.role === ROLES.INVESTIGATOR ? ROLES.MUNICIPAL_CHIEF_IIS : null);
  if (!targetRole) return { passedToRole: null, passedToId: null };
  const recipient = await resolveRecipientByRole(targetRole, municipalityId, user.id);
  if (!recipient || !canReceiveRoleInMunicipality(recipient, municipalityId)) {
    throw new SubmissionError(`No ${targetRole} account is available for this report`);
  }
  return { passedToRole: targetRole, passedToId: recipient.id };
}

/** Uploads a multipart submission's files and returns them as tagged attachment records. */
export async function storeUploads(uploads) {
  const { main, ems, supporting, supportingDocTypes, explanation } = uploads;
  if (main.length + ems.length + supporting.length + explanation.length > MAX_ATTACHMENTS) {
    throw new SubmissionError(`You can attach at most ${MAX_ATTACHMENTS} files.`);
  }
  try {
    const [mainSaved, emsSaved, supportingSaved, explanationSaved] = await Promise.all([
      saveAttachments(main, 'reports'),
      saveAttachments(ems, 'reports'),
      saveAttachments(supporting, 'reports'),
      saveAttachments(explanation, 'reports'),
    ]);
    return [
      ...mainSaved,
      ...emsSaved.map((attachment) => ({ ...attachment, kind: 'EMS' })),
      ...supportingSaved.map((attachment, index) => ({
        ...attachment,
        ...attachmentKindFields({ kind: 'SUPPORTING', docType: supportingDocTypes[index] }),
      })),
      ...explanationSaved.map((attachment) => ({ ...attachment, kind: 'EXPLANATION' })),
    ];
  } catch (uploadError) {
    throw new SubmissionError(uploadError.message);
  }
}

/**
 * A Spot Investigation is the entry point into a case: creates the linked Incident from the same
 * fields the form already collects, so later Progress/Final reports (and the overdue-check job)
 * have a stable case to hang off of.
 */
export async function createSpotIncident({ user, municipalityId, reportDate, category, subCategory, parsedContent }) {
  const incident = await createIncidentWithReference({
    municipalityId,
    dateOfIncident: new Date(parsedContent.dateOfIncident || reportDate),
    timeOfIncident: parsedContent.timeOfIncident || null,
    generalCategory: category,
    subCategory: subCategory || null,
    description: parsedContent.description || null,
    barangay: trimmedText(parsedContent.barangay, 100),
    address: trimmedText(parsedContent.address, 200),
    casualtiesInjured: toCasualtyCount(parsedContent.casualtiesInjured) ?? 0,
    casualtiesFatalities: toCasualtyCount(parsedContent.casualtiesFatalities) ?? 0,
    createdById: user.id,
  });
  return incident.id;
}

/**
 * The Final report may correct the case's casualty counts (blank on the form = keep the Spot
 * report's numbers) and records the cause of fire found. They live on the incident, which feeds
 * the Casualty Monitoring Board and the dashboard's "Causes of Fire".
 */
export async function applyFinalReportToIncident(incidentId, parsedContent) {
  const finalInjured = toCasualtyCount(parsedContent.casualtiesInjured);
  const finalFatalities = toCasualtyCount(parsedContent.casualtiesFatalities);
  const causeOfFire = typeof parsedContent.causeOfFire === 'string' ? parsedContent.causeOfFire.trim().slice(0, 200) : '';
  if (finalInjured === null && finalFatalities === null && !causeOfFire) return;
  await prisma.incident.update({
    where: { id: incidentId },
    data: {
      ...(finalInjured !== null && { casualtiesInjured: finalInjured }),
      ...(finalFatalities !== null && { casualtiesFatalities: finalFatalities }),
      ...(causeOfFire && { causeOfFire }),
    },
  });
}

// Submitting a report the Fire Marshal assigned completes that assignment (the oldest open one of
// the same report type) and tells the Fire Marshal. Never fails the submission itself.
export async function completeAssignment(user, reportType, reportId) {
  if (!ASSIGNABLE_REPORT_TYPES[reportType]) return;
  try {
    const assignment = await prisma.directive.findFirst({
      where: {
        recipientId: user.id,
        kind: DIRECTIVE_KINDS.ASSIGNMENT,
        reportType,
        status: { in: [DIRECTIVE_STATUS.PENDING, DIRECTIVE_STATUS.ACKNOWLEDGED] },
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, senderId: true },
    });
    if (!assignment) return;
    await prisma.directive.update({
      where: { id: assignment.id },
      data: { status: DIRECTIVE_STATUS.COMPLETED, respondedAt: new Date() },
    });
    await prisma.notification.create({
      data: {
        userId: assignment.senderId,
        reportId,
        message: `${user.name} submitted the ${ASSIGNABLE_REPORT_TYPES[reportType].label} report you assigned.`,
        type: NOTIFICATION_TYPES.DIRECTIVE_UPDATED,
      },
    });
  } catch (error) {
    console.error('Failed to complete the assignment:', error);
  }
}

const investigationRecipientsWhere = (municipalityId) => ({
  isActive: true,
  OR: [
    { role: ROLES.PROVINCIAL_CHIEF_IIS },
    { role: ROLES.MARSHAL },
    { role: ROLES.MUNICIPAL_CHIEF_IIS, municipalityId },
    { role: ROLES.MUNICIPAL_FIRE_MARSHAL, municipalityId },
    { role: ROLES.MUNICIPAL_CHIEF_OPERATION, municipalityId },
  ].filter((condition) => condition.role),
});

/**
 * Tells the reviewers about a new report: its recipient, or — for an investigation report with no
 * recipient — every reviewer who may receive one in that municipality.
 */
export async function notifyNewReport({ user, report, reportType, municipalityId, passedToId }) {
  const message = `New ${reportType} report submitted by ${user.name}`;
  if (passedToId) {
    await notifyReportRecipients({ report, message, type: NOTIFICATION_TYPES.REPORT_SUBMITTED, excludeUserId: user.id });
    return;
  }
  if (user.role !== ROLES.INVESTIGATOR || !INVESTIGATION_REPORT_TYPES.includes(reportType)) return;
  const recipients = await prisma.user.findMany({ where: investigationRecipientsWhere(municipalityId), select: { id: true } });
  const uniqueRecipientIds = [...new Set(recipients.map((recipient) => recipient.id))];
  if (!uniqueRecipientIds.length) return;
  await prisma.notification.createMany({
    data: uniqueRecipientIds.map((userId) => ({ userId, message, type: NOTIFICATION_TYPES.REPORT_SUBMITTED, reportId: report.id })),
  });
}
