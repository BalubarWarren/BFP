'use client';

import Link from 'next/link';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { getCaseFollowUp, getCaseProgressReport } from '../../lib/report-workflow';
import { getFollowUpDelay } from '../../lib/report-timeliness';

// The only way into the Progress and Final Investigation forms: they continue a case that an
// approved Spot (or Progress) report already opened, so instead of standalone menu entries the
// investigator presses the next step right on that report's row and lands on the form with the
// incident preselected.
// From a finalized Spot report, Progress is the expected next step, with "skip to Final" offered
// as a quieter secondary link. From a finalized Progress report, only Final is left.
export default function CaseFollowUpCta({ report, allReports }) {
  const { showProgressCta, showFinalCta, hasProgressSubmitted, hasFinalSubmitted } = getCaseFollowUp(report, allReports);

  if (!showProgressCta && !showFinalCta) {
    // A Spot report whose case already moved on: point to where the next step now lives.
    if (report.reportType === 'SPOT_INVESTIGATION' && hasProgressSubmitted && !hasFinalSubmitted) {
      const progress = getCaseProgressReport(report, allReports);
      return (
        <p className="max-w-[12rem] text-xs text-gray-500">
          Progress report filed. The Final report is started from there.
        </p>
      );
    }
    return null;
  }

  // Demo reports use synthetic negative incident ids that don't exist in the real `incidents`
  // table, so only carry the id forward when it's real (positive).
  const linkedIncidentId = report.incidentId > 0 ? report.incidentId : null;
  const incidentQuery = linkedIncidentId ? `?incidentId=${linkedIncidentId}` : '';

  // The next report is already past its deadline: say up front that the form will ask for an
  // Explanation Report, so the investigator knows where it goes.
  const followUp = report.followUpDelay
    || getFollowUpDelay(report, (allReports || []).filter((r) => r.incidentId === report.incidentId && r.id !== report.id));
  const isLate = followUp?.level === 'delayed';

  const primaryHref = showProgressCta ? `/municipal/reports/progress${incidentQuery}` : `/municipal/reports/final${incidentQuery}`;
  const primaryLabel = showProgressCta ? 'Start Progress Report' : 'Start Final Report';

  return (
    <div className="flex flex-col items-start gap-1">
      <Link
        href={primaryHref}
        className="btn btn-primary text-sm py-1.5 px-3 inline-flex items-center gap-1.5 whitespace-nowrap"
      >
        {primaryLabel} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
      {isLate && (
        <p className="flex max-w-[16rem] items-start gap-1 text-xs font-medium text-red-700 dark:text-red-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          <span>Late: write your Explanation Report at the top of the form.</span>
        </p>
      )}
      {showProgressCta && showFinalCta && (
        <Link
          href={`/municipal/reports/final${incidentQuery}`}
          className="text-xs font-semibold text-gray-500 hover:text-bfp-navy hover:underline"
        >
          or skip to Final Report
        </Link>
      )}
    </div>
  );
}
