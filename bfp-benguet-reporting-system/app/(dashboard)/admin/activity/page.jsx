'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { History, CheckCircle2, Undo2, MessageSquare, AlertTriangle, Megaphone, Trash2, ArchiveRestore, FolderArchive, XCircle, CalendarDays, UserCheck } from 'lucide-react';
import SessionExpiredBanner from '../../../../components/common/SessionExpiredBanner';
import PageHeader from '../../../../components/common/PageHeader';
import TableSkeleton from '../../../../components/common/TableSkeleton';
import ReportDetailsModal from '../../../../components/reports/ReportDetailsModal';
import { formatDateTime, isAuthError, parseJsonField } from '../../../../lib/utils';

const ACTION_META = {
  APPROVE_REPORT: { label: 'Approved', icon: CheckCircle2, className: 'bg-bfp-green/15 text-bfp-green' },
  RETURN_REPORT: { label: 'Returned', icon: Undo2, className: 'bg-bfp-red/10 text-bfp-red' },
  TEXT_BLAST_REPORT: { label: 'Text Blast', icon: MessageSquare, className: 'bg-bfp-navy/10 text-bfp-navy' },
  SEND_DIRECTIVE: { label: 'Directive', icon: Megaphone, className: 'bg-bfp-amber/15 text-amber-800' },
  TRASH_REPORT: { label: 'Moved to Trash', icon: Trash2, className: 'bg-gray-100 text-gray-800' },
  RESTORE_REPORT: { label: 'Restored', icon: ArchiveRestore, className: 'bg-bfp-green/15 text-bfp-green' },
  PURGE_REPORT: { label: 'Permanently Deleted', icon: XCircle, className: 'bg-bfp-red/10 text-bfp-red' },
  ARCHIVE_REPORT_VERSION: { label: 'Revised', icon: FolderArchive, className: 'bg-amber-50 text-amber-800' },
  SET_DUTY_SCHEDULE: { label: 'Duty Schedule', icon: CalendarDays, className: 'bg-bfp-navy/10 text-bfp-navy' },
  SET_DUTY_STATUS: { label: 'Duty Status', icon: UserCheck, className: 'bg-bfp-navy/10 text-bfp-navy' },
};

const DUTY_STATUS_LABELS = { ON_LEAVE: 'On Leave', UNAVAILABLE: 'Unavailable', ON_DUTY: 'On Duty (called in)' };

const formatReportType = (type) =>
  type
    ?.replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase()) || '-';

const describeChanges = (entry) => {
  const changes = parseJsonField(entry.changes, {});
  if (entry.action === 'APPROVE_REPORT' || entry.action === 'RETURN_REPORT') {
    return changes.remarks ? `"${changes.remarks}"` : '—';
  }
  if (entry.action === 'TEXT_BLAST_REPORT') {
    const roles = (changes.recipientRoles || []).map(formatReportType).join(', ');
    return `Sent to ${changes.recipientCount ?? '?'} recipient(s)${roles ? ` — ${roles}` : ''}`;
  }
  if (entry.action === 'SEND_DIRECTIVE') {
    return `${changes.kind === 'ASSIGNMENT' ? `Assigned ${formatReportType(changes.reportType)}` : 'Message'} to ${changes.recipientName ?? '?'}`;
  }
  if (entry.action === 'TRASH_REPORT' || entry.action === 'RESTORE_REPORT') {
    return formatReportType(changes.reportType);
  }
  if (entry.action === 'ARCHIVE_REPORT_VERSION') {
    return `${formatReportType(changes.reportType)}, version ${changes.version ?? '?'} replaced`;
  }
  if (entry.action === 'PURGE_REPORT') {
    return changes.label || '—';
  }
  if (entry.action === 'SET_DUTY_SCHEDULE') {
    return `${changes.investigatorName ?? '?'}: ${changes.schedule ?? '—'}`;
  }
  if (entry.action === 'SET_DUTY_STATUS') {
    return changes.status
      ? `${DUTY_STATUS_LABELS[changes.status] || changes.status} until ${changes.until}${changes.note ? ` — "${changes.note}"` : ''}`
      : 'Back to schedule';
  }
  return '—';
};

export default function ActivityLogPage() {
  const [entries, setEntries] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [viewTarget, setViewTarget] = useState(null);

  useEffect(() => {
    void fetchEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterAction]);

  const fetchEntries = async () => {
    try {
      setLoading(true);
      setError('');
      const token = sessionStorage.getItem('token');
      const params = new URLSearchParams();
      if (filterAction) params.append('action', filterAction);
      const res = await axios.get(`/api/audit-log?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEntries(res.data.entries || []);
      setNextCursor(res.data.nextCursor || null);
    } catch (err) {
      if (isAuthError(err)) {
        setSessionExpired(true);
        return;
      }
      console.error('Failed to load activity log:', err);
      setError(err.response?.data?.error || 'Failed to load activity log. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (!nextCursor) return;
    try {
      setLoadingMore(true);
      const token = sessionStorage.getItem('token');
      const params = new URLSearchParams();
      if (filterAction) params.append('action', filterAction);
      params.append('cursor', nextCursor);
      const res = await axios.get(`/api/audit-log?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEntries((prev) => [...prev, ...(res.data.entries || [])]);
      setNextCursor(res.data.nextCursor || null);
    } catch (err) {
      if (isAuthError(err)) {
        setSessionExpired(true);
        return;
      }
      console.error('Failed to load more activity:', err);
      setError(err.response?.data?.error || 'Failed to load more activity. Please try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        icon={History}
        eyebrow="System Administrator"
        title="Activity Log"
        description="Every report approval, return, text blast, and deletion, in one place. Click a report to view its details."
      />

      {sessionExpired && <SessionExpiredBanner />}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-gray-900">Recent Activity ({entries.length})</h2>
            <p className="text-sm text-gray-500">Loaded 50 at a time, most recent first.</p>
          </div>
          <div className="w-full md:w-64">
            <label className="form-label" htmlFor="activity-filter-action">Action</label>
            <select id="activity-filter-action"
              className="form-select"
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              disabled={loading}
            >
              <option value="">All Actions</option>
              <option value="APPROVE_REPORT">Approved</option>
              <option value="RETURN_REPORT">Returned</option>
              <option value="TEXT_BLAST_REPORT">Text Blast</option>
              <option value="SEND_DIRECTIVE">Directive</option>
              <option value="ARCHIVE_REPORT_VERSION">Revised</option>
              <option value="TRASH_REPORT">Moved to Trash</option>
              <option value="RESTORE_REPORT">Restored</option>
              <option value="PURGE_REPORT">Permanently Deleted</option>
              <option value="SET_DUTY_SCHEDULE">Duty Schedule</option>
              <option value="SET_DUTY_STATUS">Duty Status</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={8} columns={5} />
        ) : error ? (
          <div className="flex min-h-56 flex-col items-center justify-center bg-gray-50 p-10 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
              <AlertTriangle className="w-6 h-6 text-bfp-red" />
            </div>
            <p className="text-lg font-semibold text-bfp-navy">Couldn't load activity</p>
            <p className="mt-1 text-sm text-gray-500">{error}</p>
            <button type="button" onClick={fetchEntries} className="btn btn-secondary mt-4 px-6">
              Try Again
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center bg-gray-50 p-10 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
              <History className="w-6 h-6 text-gray-400" />
            </div>
            <p className="text-lg font-semibold text-bfp-navy">No activity found</p>
            <p className="mt-1 text-sm text-gray-500">
              {filterAction ? 'No actions match the selected filter.' : 'Activity will appear here as reports are reviewed.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="bg-gray-50">
                  <tr className="border-b border-gray-200">
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500">When</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500">Action</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500">Actor</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500">Report</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-gray-500">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {entries.map((entry, index) => {
                    const meta = ACTION_META[entry.action] || { label: entry.action, icon: History, className: 'bg-gray-100 text-gray-800' };
                    const Icon = meta.icon;
                    return (
                      <tr
                        key={entry.id}
                        className="row-fade-in hover:bg-gray-50"
                        style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
                      >
                        <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">{formatDateTime(entry.createdAt)}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${meta.className}`}>
                            <Icon className="w-3.5 h-3.5" /> {meta.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm">
                          <p className="font-semibold text-gray-900">{entry.actor?.name || 'Unknown user'}</p>
                          <p className="text-xs text-gray-500">{entry.actor?.role?.replace(/_/g, ' ') || '—'}</p>
                        </td>
                        <td className="px-5 py-4 text-sm">
                          {entry.report ? (
                            <button
                              type="button"
                              onClick={() => setViewTarget(entry.report)}
                              className="text-left group"
                              title="View report details"
                            >
                              <p className="font-semibold text-gray-900 group-hover:text-bfp-red group-hover:underline">{formatReportType(entry.report.reportType)}</p>
                              <p className="text-xs text-gray-500">
                                {entry.report.incident?.referenceNumber || 'No reference'} · {entry.report.municipality?.name}
                              </p>
                            </button>
                          ) : (
                            <p className="text-xs italic text-gray-400">Report no longer exists</p>
                          )}
                        </td>
                        <td className="px-5 py-4 max-w-xs truncate text-sm text-gray-600" title={describeChanges(entry)}>
                          {describeChanges(entry)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {nextCursor && (
              <div className="border-t border-gray-200 p-4 text-center">
                <button type="button" onClick={loadMore} disabled={loadingMore} className="btn btn-secondary px-6">
                  {loadingMore ? 'Loading…' : 'Load More'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {viewTarget && (
        <ReportDetailsModal report={viewTarget} onClose={() => setViewTarget(null)} showHistory />
      )}
    </div>
  );
}
