// The report list behind GET /api/reports: which reports each role may list, the fields returned,
// and the red/green timeliness flags.
import prisma from './prisma';
import { getSubmissionTimeliness, getFollowUpDelay } from './report-timeliness';
import { getCollaboratingReportIds } from './report-requests';
import { ROLES, NOTIFICATION_TYPES, canViewArchive } from './constants';
import {
  MUNICIPAL_REVIEWER_ROLES,
  PROVINCIAL_REVIEWER_ROLES,
  canViewApprovedArchive,
  approvedArchiveWhere,
  FINALLY_APPROVED_WHERE,
} from './report-access';

export const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

// Safety cap on list results — orderBy is already createdAt desc, so this returns the most
// recent reports rather than silently truncating in an unpredictable order.
export const MAX_LIST_RESULTS = 200;

// select (not include) — this list is polled every 15s from the municipal/admin/provincial
// dashboards, up to MAX_LIST_RESULTS rows at a time; `content` is dropped since nothing in any
// list view reads it (only the single-report detail fetch, GET /api/reports/[id], does).
// `attachments` stays: a couple of report-detail modals fall back to it from the list payload
// while their own detail fetch is still in flight.
export const REPORT_LIST_SELECT = {
  id: true,
  reportType: true,
  status: true,
  municipalityId: true,
  reportDate: true,
  category: true,
  respondingUnits: true,
  respondingOfficer: true,
  reportingOfficerRank: true,
  stationCommanderName: true,
  remarks: true,
  passedToRole: true,
  passedToId: true,
  submittedAt: true,
  reviewedAt: true,
  reviewedById: true,
  submittedById: true,
  attachments: true,
  qrToken: true,
  createdAt: true,
  updatedAt: true,
  incidentId: true,
  municipality: { select: { id: true, name: true } },
  submittedBy: { select: { id: true, name: true, email: true, rank: true } },
  reviewedBy: { select: { id: true, name: true, role: true } },
  // dateOfIncident/barangay/address/subCategory feed the shared report search
  // (lib/report-search.js): incident date, location and classification filters.
  incident: {
    select: {
      id: true,
      referenceNumber: true,
      generalCategory: true,
      subCategory: true,
      status: true,
      dateOfIncident: true,
      timeOfIncident: true,
      barangay: true,
      address: true,
    },
  },
};

const textBlastTo = (user) => ({
  notifications: { some: { userId: user.id, type: NOTIFICATION_TYPES.REPORT_TEXT_BLAST } },
});

// A reviewer's "reviewed" copy needs to survive later reviewers touching the same report —
// see the AuditLog write in POST /api/reports/[id]/approve for why this can't just be
// Report.reviewedById (which is intentionally overwritten by every subsequent review).
async function reviewedReportIds(user) {
  const reviewLogs = await prisma.auditLog.findMany({
    where: { userId: user.id, action: { in: ['APPROVE_REPORT', 'RETURN_REPORT'] } },
    select: { reportId: true },
    distinct: ['reportId'],
  });
  return reviewLogs.map((log) => log.reportId).filter((id) => id !== null);
}

// Investigators see their own reports, plus the ones they co-edit by approved Letter of Order
// (lib/report-requests.js).
async function ownReportsWhere(user, base = {}) {
  const collaboratingIds = await getCollaboratingReportIds(user.id);
  if (!collaboratingIds.length) return { ...base, submittedById: user.id };
  return { ...base, OR: [{ submittedById: user.id }, { id: { in: collaboratingIds } }] };
}

// Municipal reviewers: incoming reports assigned to their account or role in their municipality,
// plus text blasts sent to them.
const municipalInboxWhere = (user) => ({
  OR: [
    {
      AND: [
        { municipalityId: user.municipalityId },
        { OR: [{ passedToId: user.id }, { passedToRole: user.role }] },
      ],
    },
    textBlastTo(user),
  ],
});

// Provincial/legacy reviewers: reports passed to them by id or to their role, plus text blasts.
const provincialInboxWhere = (user) => ({
  OR: [{ passedToId: user.id }, { passedToRole: user.role }, textBlastTo(user)],
});

/**
 * The reports `user` may list for `view` (incoming | outgoing | approved | all), as a Prisma
 * where clause, or null when the user may not list reports at all.
 */
export async function reportListWhere(user, view) {
  // The shared Reports archive: every report that cleared final (Provincial Chief IIS) approval,
  // read by the provincial reviewer plus the two municipal reviewers who signed off earlier in
  // the chain. This comes first because it deliberately ignores the per-role "is it assigned to
  // me" routing below — a finished report is assigned to nobody.
  if (view === 'approved') {
    // The Archive page (/archive). Investigators see their own finished reports (including ones
    // they co-investigate); reviewers and admins as scoped by approvedArchiveWhere.
    if (user.role === ROLES.INVESTIGATOR) {
      const collaboratingIds = await getCollaboratingReportIds(user.id);
      return {
        ...FINALLY_APPROVED_WHERE,
        OR: [{ submittedById: user.id }, ...(collaboratingIds.length ? [{ id: { in: collaboratingIds } }] : [])],
      };
    }
    if (canViewApprovedArchive(user) || canViewArchive(user.role)) return approvedArchiveWhere(user);
    return null;
  }
  if (user.role === ROLES.INVESTIGATOR) return ownReportsWhere(user);
  // Admins see ALL reports — no where filter (view=all returns everything).
  if (ADMIN_ROLES.includes(user.role)) return {};

  const isMunicipal = MUNICIPAL_REVIEWER_ROLES.includes(user.role);
  if (!isMunicipal && !PROVINCIAL_REVIEWER_ROLES.includes(user.role)) return null;
  // Reviewers' "outgoing" list: the reports they reviewed.
  if (view === 'outgoing') return { id: { in: await reviewedReportIds(user) } };
  return isMunicipal ? municipalInboxWhere(user) : provincialInboxWhere(user);
}

/** Adds the optional reportType / status / municipalityId filters to a list where clause. */
export function applyListFilters(where, user, { reportType, status, municipalityId, view }) {
  const filtered = { ...where };
  if (reportType) filtered.reportType = reportType;
  // `status` is ignored for the approved archive — letting it through would overwrite the
  // status: APPROVED the archive's where clause is built on, turning a read-only archive of
  // finished reports into an unrestricted list of every report in the province.
  if (status && view !== 'approved') filtered.status = status;
  if (municipalityId && (PROVINCIAL_REVIEWER_ROLES.includes(user.role) || ADMIN_ROLES.includes(user.role))) {
    filtered.municipalityId = Number.parseInt(municipalityId);
  }
  return filtered;
}

/**
 * Red/green timeliness for every listed report (lib/report-timeliness.js): was it submitted
 * within its deadline, and — for a finalized Spot/Progress report — is the case's next report
 * overdue. One query for the cases' other reports.
 */
export async function withTimeliness(reports) {
  const incidentIds = [...new Set(reports.map((r) => r.incidentId).filter(Boolean))];
  const caseRows = incidentIds.length
    ? await prisma.report.findMany({
        where: { incidentId: { in: incidentIds } },
        select: { id: true, incidentId: true, reportType: true, status: true, passedToId: true, reviewedAt: true, submittedAt: true },
      })
    : [];
  const caseByIncident = new Map();
  for (const row of caseRows) {
    if (!caseByIncident.has(row.incidentId)) caseByIncident.set(row.incidentId, []);
    caseByIncident.get(row.incidentId).push(row);
  }
  const now = new Date();
  return reports.map((report) => {
    const caseReports = (caseByIncident.get(report.incidentId) || []).filter((r) => r.id !== report.id);
    return {
      ...report,
      timeliness: getSubmissionTimeliness(report, { incident: report.incident, caseReports }),
      followUpDelay: getFollowUpDelay(report, caseReports, now),
    };
  });
}
