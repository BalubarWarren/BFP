import { NextResponse } from 'next/server';
import prisma from '../../../../../lib/prisma';
import { getUserFromRequest, PUBLIC_USER_SELECT } from '../../../../../lib/auth';
import { ROLES, REPORT_STATUS, NOTIFICATION_TYPES } from '../../../../../lib/constants';
import { getDemoReportById, isDemoReportId } from '../../../../../lib/demo-reports';
import { generateQrToken } from '../../../../../lib/qr-token';
import { MUNICIPAL_REVIEWER_ROLES, PROVINCIAL_REVIEWER_ROLES, isReportRecipient } from '../../../../../lib/report-access';
import { parseIdParam, invalidIdResponse, readJsonBody, checkText } from '../../../../../lib/validation';

export async function POST(request, { params }) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const allowedReviewers = [
      ROLES.MUNICIPAL_CHIEF_IIS,
      ROLES.MUNICIPAL_CHIEF_OPERATION,
      ROLES.MUNICIPAL_FIRE_MARSHAL,
      ROLES.PROVINCIAL_CHIEF_IIS,
      ROLES.MARSHAL, // legacy compatibility
      ROLES.CHIEF_INVESTIGATOR_IIS, // compatibility
    ];

    if (!allowedReviewers.includes(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    if (isDemoReportId(params.id)) {
      const demoReport = getDemoReportById(user, params.id);

      if (!demoReport) {
        return NextResponse.json(
          { error: 'This demo report is not assigned to your account or role' },
          { status: 403 }
        );
      }

      const body = await request.json();
      const { action, remarks } = body;

      if (!['approve', 'reject'].includes(action)) {
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
      }

      const updatedDemoReport = {
        ...demoReport,
        status: action === 'reject' ? REPORT_STATUS.RETURNED : REPORT_STATUS.APPROVED,
        remarks: remarks || demoReport.remarks,
        reviewedAt: new Date().toISOString(),
        reviewedById: user.id,
        reviewedBy: {
          id: user.id,
          name: user.email,
          role: user.role,
        },
      };

      return NextResponse.json({
        report: updatedDemoReport,
        message:
          action === 'reject'
            ? 'Demo report returned for revision'
            : 'Demo report approved successfully',
      });
    }

    const reportId = parseIdParam(params.id);
    if (reportId === null) return invalidIdResponse();

    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        submittedBy: { select: PUBLIC_USER_SELECT },
        reviewedBy: { select: PUBLIC_USER_SELECT },
        municipality: true,
      },
    });

    if (!report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      );
    }

    const parsed = await readJsonBody(request);
    if (parsed.response) return parsed.response;
    const { action, remarks } = parsed.body || {}; // action: 'approve', 'reject'

    // Remarks are shown to the investigator and kept on the report — same text rules as reports.
    const remarksError = checkText(remarks, 'Remarks');
    if (remarksError) {
      return NextResponse.json({ error: remarksError }, { status: 400 });
    }

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    if (!isReportRecipient(report, user)) {
      // Another reviewer with the same role acted while this one had the report open.
      const reviewer = report.reviewedBy;
      if (
        report.status !== REPORT_STATUS.SUBMITTED &&
        reviewer?.role === user.role &&
        reviewer.id !== user.id &&
        (PROVINCIAL_REVIEWER_ROLES.includes(user.role) || report.municipalityId === user.municipalityId)
      ) {
        return NextResponse.json(
          { error: 'This report was already acted on by another reviewer. Refresh to see its current status.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: 'This report is not currently assigned to your account or role' },
        { status: 403 }
      );
    }

    // A municipal approval routes the report back to its submitter (passedToId = submittedById).
    // When that submitter is itself a reviewer-tier account, isReportRecipient matches them — so
    // without this they could approve their own report.
    if (report.submittedById === user.id) {
      return NextResponse.json(
        { error: 'You cannot approve or return a report you submitted yourself' },
        { status: 403 }
      );
    }

    let newStatus = REPORT_STATUS.SUBMITTED;
    let nextPassedToRole = null;
    let nextPassedToId = null;
    let isFinalApproval = false;

    if (action === 'reject') {
      // All reviewers return the report directly to the original investigator with corrections
      newStatus = REPORT_STATUS.RETURNED;
      nextPassedToRole = report.submittedBy.role;
      nextPassedToId = report.submittedById;
    } else {
      // approve
      newStatus = REPORT_STATUS.APPROVED;
      if ([ROLES.MUNICIPAL_CHIEF_IIS, ROLES.MUNICIPAL_CHIEF_OPERATION, ROLES.MUNICIPAL_FIRE_MARSHAL].includes(user.role)) {
        // Municipal reviewers cannot forward — they approve the report and return it to the
        // investigator. The investigator then decides to submit to the next level.
        nextPassedToRole = report.submittedBy.role;
        nextPassedToId = report.submittedById;
      } else {
        // Provincial Chief IIS / Marshal — final approver, nothing left to forward
        isFinalApproval = true;
      }
    }

    // Who the investigator should forward this approval to next
    const nextStepLabel = user.role === ROLES.MUNICIPAL_FIRE_MARSHAL
      ? 'Provincial Chief IIS'
      : 'Municipal Fire Marshal';
    const REVIEWER_ROLE_LABELS = {
      [ROLES.MUNICIPAL_CHIEF_IIS]: 'Municipal Chief IIS',
      [ROLES.MUNICIPAL_CHIEF_OPERATION]: 'Municipal Chief Operation',
      [ROLES.MUNICIPAL_FIRE_MARSHAL]: 'Municipal Fire Marshal',
    };
    const reviewerLabel = REVIEWER_ROLE_LABELS[user.role] || user.role.replace(/_/g, ' ');

    // isReportRecipient matches by role (not just passedToId), so two different accounts holding
    // the same reviewer role can both legitimately load this report and act on it concurrently.
    // Guarding the update with the exact status/passedToId we just read means only the first of
    // two racing approve/reject calls actually applies — the loser gets a clear conflict instead
    // of silently overwriting the winner's result with mismatched notifications/audit trail.
    const updateResult = await prisma.report.updateMany({
      where: {
        id: report.id,
        status: report.status,
        passedToId: report.passedToId,
      },
      data: {
        status: newStatus,
        reviewedAt: new Date(),
        reviewedById: user.id,
        remarks: remarks || null,
        passedToRole: nextPassedToRole,
        passedToId: nextPassedToId,
        // Reports get their QR code when first passed (POST /api/reports) and keep it — this only
        // fills one in for a report passed before that, so it's never overwritten.
        ...(!report.qrToken && { qrToken: generateQrToken() }),
      },
    });

    if (updateResult.count === 0) {
      return NextResponse.json(
        { error: 'This report was already acted on by another reviewer. Refresh to see its current status.' },
        { status: 409 }
      );
    }

    const updatedReport = await prisma.report.findUnique({
      where: { id: report.id },
      include: {
        submittedBy: { select: PUBLIC_USER_SELECT },
        municipality: true,
      },
    });

    // reviewedById only ever holds the *current/last* reviewer — every subsequent review
    // overwrites it, which is exactly what the resubmit-routing logic in PATCH /api/reports/[id]
    // needs. But it also means an earlier reviewer (e.g. the Municipal Chief IIS) loses their own
    // "Reports Reviewed" copy the moment the next reviewer acts. This AuditLog row is a permanent,
    // append-only record of the action that GET /api/reports?view=outgoing reads from instead, so
    // every reviewer who has ever approved/returned this report keeps a visible copy going forward.
    await prisma.auditLog.create({
      data: {
        action: action === 'approve' ? 'APPROVE_REPORT' : 'RETURN_REPORT',
        userId: user.id,
        reportId: report.id,
        changes: JSON.stringify({ reviewerRole: user.role, remarks: remarks || null }),
      },
    });

    // Notify original submitter: approved-pending-forward, finally approved, or returned
    if (newStatus === REPORT_STATUS.APPROVED && !isFinalApproval) {
      await prisma.notification.create({
        data: {
          userId: report.submittedById,
          message: `Your ${updatedReport.reportType} report has been approved by ${reviewerLabel}. Please submit it to the ${nextStepLabel}.`,
          type: NOTIFICATION_TYPES.REPORT_APPROVED,
          reportId: report.id,
        },
      });
    } else if (newStatus === REPORT_STATUS.APPROVED || newStatus === REPORT_STATUS.RETURNED) {
      await prisma.notification.create({
        data: {
          userId: report.submittedById,
          message:
            newStatus === REPORT_STATUS.APPROVED
              ? `Your report from ${updatedReport.municipality.name} has been approved by Provincial Chief IIS.`
              : `Your report from ${updatedReport.municipality.name} was returned for revision${remarks ? `: ${remarks}` : '.'}`,
          type:
            newStatus === REPORT_STATUS.APPROVED
              ? NOTIFICATION_TYPES.REPORT_APPROVED
              : NOTIFICATION_TYPES.REPORT_RETURNED,
          reportId: report.id,
        },
      });
    }

    return NextResponse.json({
      report: updatedReport,
      message:
        action === 'reject'
          ? 'Report returned to investigator for revision'
          : isFinalApproval
            ? 'Report approved successfully'
            : `Report approved — returned to investigator to forward to the ${nextStepLabel}`,
    });
  } catch (error) {
    console.error('Error approving/rejecting report:', error);
    return NextResponse.json(
      { error: 'Failed to process report' },
      { status: 500 }
    );
  }
}
