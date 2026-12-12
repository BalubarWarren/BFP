import { NextResponse } from 'next/server';
import prisma from '../../../lib/prisma';
import { getUserFromRequest, PUBLIC_USER_SELECT } from '../../../lib/auth';
import { ROLES, REPORT_STATUS } from '../../../lib/constants';
import { filterDemoReports, getDemoReportsForUser } from '../../../lib/demo-reports';
import { generateQrToken } from '../../../lib/qr-token';
import { readJsonBody } from '../../../lib/validation';
import { reportListWhere, applyListFilters, withTimeliness, REPORT_LIST_SELECT, MAX_LIST_RESULTS } from '../../../lib/report-list';
import {
  SUBMITTER_ROLES,
  SubmissionError,
  parseJsonField,
  collectUploads,
  parseUploadedAttachments,
  validateReportInput,
  checkIncidentMunicipality,
  checkFollowUpCase,
  checkLateSubmission,
  checkHasMainAttachment,
  checkOwnMunicipality,
  resolveRecipient,
  storeUploads,
  createSpotIncident,
  applyFinalReportToIncident,
  completeAssignment,
  notifyNewReport,
} from '../../../lib/report-submission';

export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get('reportType');
    const status = searchParams.get('status');
    const municipalityId = searchParams.get('municipalityId');
    const view = searchParams.get('view'); // incoming | outgoing | approved | all

    const where = await reportListWhere(user, view);
    if (!where) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const reports = await prisma.report.findMany({
      where: applyListFilters(where, user, { reportType, status, municipalityId, view }),
      select: REPORT_LIST_SELECT,
      orderBy: { createdAt: 'desc' },
      take: MAX_LIST_RESULTS,
    });
    const demoReports = filterDemoReports(getDemoReportsForUser(user), { reportType, status, view });

    return NextResponse.json({ reports: [...demoReports, ...(await withTimeliness(reports))] });
  } catch (error) {
    console.error('Error fetching reports:', error);
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
}

// The submitted fields: a multipart form (files attached) or JSON (files already uploaded to
// storage by the browser, see lib/submit-report.js).
async function readSubmission(request) {
  const isMultipart = (request.headers.get('content-type') || '').includes('multipart/form-data');
  if (isMultipart) {
    const formData = await request.formData();
    return { isMultipart, formData, body: Object.fromEntries(formData.entries()) };
  }
  const parsed = await readJsonBody(request);
  if (parsed.response) return { response: parsed.response };
  return { isMultipart, formData: null, body: parsed.body || {} };
}

export async function POST(request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // Allowed workflow submitters
    if (!SUBMITTER_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const submission = await readSubmission(request);
    if (submission.response) return submission.response;
    const { isMultipart, formData, body } = submission;
    const { reportType, incidentId, reportDate, category, subCategory, respondingUnits, respondingOfficer, reportingOfficerRank, stationCommanderName } = body;

    const municipalityId = Number.parseInt(body.municipalityId);
    const parsedIncidentId = incidentId ? Number.parseInt(incidentId) : null;
    const parsedContent = parseJsonField(body.content, {});
    const uploads = collectUploads(formData);
    let attachments = isMultipart ? [] : parseUploadedAttachments(body.attachments);

    // Every check runs before anything is stored or uploaded.
    validateReportInput(body, parsedContent);
    await checkIncidentMunicipality(parsedIncidentId, municipalityId);
    await checkFollowUpCase(reportType, parsedIncidentId);
    await checkLateSubmission({ reportType, reportDate, incidentId: parsedIncidentId, parsedContent, attachments, explanationUploads: uploads.explanation });
    checkHasMainAttachment(attachments, uploads.main);
    checkOwnMunicipality(user, municipalityId);
    const { passedToRole, passedToId } = await resolveRecipient(user, body.passedToRole, municipalityId);

    if (isMultipart) attachments = await storeUploads(uploads);

    const effectiveIncidentId =
      reportType === 'SPOT_INVESTIGATION' && !parsedIncidentId
        ? await createSpotIncident({ user, municipalityId, reportDate, category, subCategory, parsedContent })
        : parsedIncidentId;

    const report = await prisma.report.create({
      data: {
        reportType,
        municipalityId,
        incidentId: effectiveIncidentId,
        reportDate: new Date(reportDate),
        content: JSON.stringify(parsedContent),
        category: category || null,
        respondingUnits,
        respondingOfficer,
        reportingOfficerRank,
        stationCommanderName,
        attachments: attachments.length ? JSON.stringify(attachments) : null,
        passedToRole,
        passedToId,
        status: REPORT_STATUS.SUBMITTED,
        submittedById: user.id,
        // Issued the moment the investigator passes the report, and kept for life — see lib/qr-token.js.
        qrToken: generateQrToken(),
      },
      include: {
        municipality: true,
        submittedBy: { select: PUBLIC_USER_SELECT },
        incident: true,
        passedTo: { select: PUBLIC_USER_SELECT },
      },
    });

    if (reportType === 'FINAL_INVESTIGATION' && effectiveIncidentId) {
      await applyFinalReportToIncident(effectiveIncidentId, parsedContent);
    }

    // Completing the investigator's assignment is independent of the reviewer notifications,
    // so both run at the same time rather than one after the other. It never throws.
    const assignmentDone = user.role === ROLES.INVESTIGATOR ? completeAssignment(user, reportType, report.id) : null;
    await notifyNewReport({ user, report, reportType, municipalityId, passedToId });
    await assignmentDone;

    return NextResponse.json({ report, message: 'Report created successfully' }, { status: 201 });
  } catch (error) {
    if (error instanceof SubmissionError) {
      return NextResponse.json({ error: error.message, ...error.extra }, { status: error.status });
    }
    console.error('Error creating report:', error);
    return NextResponse.json({ error: 'Failed to create report' }, { status: 500 });
  }
}
