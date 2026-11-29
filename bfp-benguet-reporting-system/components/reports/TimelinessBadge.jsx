import { Clock, CheckCircle2 } from 'lucide-react';

// Timeliness indicator for a report row (computed server-side in GET /api/reports, see
// lib/report-timeliness.js). "Delayed" only ever means a report that still hasn't been submitted:
// a submitted report shows just its status (Submitted, Approved, ...), with no On time / Delayed
// of its own. Once a Spot or Progress report is finally approved, its row tracks the case's next
// report: gray "Waiting for Progress report" before its period opens, amber "due in X days" inside
// it (7-15 / 30-45 days), red "delayed · X days" once it's overdue and still not submitted, and
// gray "Progress report submitted" once it's filed.
// Shown as plain colored text (no box/background).
const FOLLOW_UP_COLOR = {
  waiting: 'text-gray-500 dark:text-gray-400',
  submitted: 'text-gray-500 dark:text-gray-400',
  due: 'text-amber-700 dark:text-amber-300',
  delayed: 'text-red-700 dark:text-red-300',
};

export default function TimelinessBadge({ report, className = '' }) {
  const followUp = report?.followUpDelay;
  if (!followUp) return null;

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 ${className}`}>
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${FOLLOW_UP_COLOR[followUp.level] || FOLLOW_UP_COLOR.waiting}`}
        title={followUp.detail}
      >
        {followUp.level === 'submitted' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />} {followUp.label}
      </span>
    </div>
  );
}
