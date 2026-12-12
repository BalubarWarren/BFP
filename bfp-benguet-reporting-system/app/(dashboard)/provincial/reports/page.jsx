'use client';

import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Flame, ClipboardCheck } from 'lucide-react';
import StatusBadge from '../../../../components/common/StatusBadge';
import TimelinessBadge from '../../../../components/reports/TimelinessBadge';
import ReportExtras from '../../../../components/reports/ReportExtras';
import SessionExpiredBanner from '../../../../components/common/SessionExpiredBanner';
import { useToast } from '../../../../components/common/ToastProvider';
import { formatDateTime, isAuthError, parseJsonField } from '../../../../lib/utils';
import AttachmentList from '../../../../components/reports/AttachmentList';
import TableSkeleton from '../../../../components/common/TableSkeleton';
import PageHeader from '../../../../components/common/PageHeader';
import { useEscapeKey } from '../../../../hooks/useEscapeKey';
import ReportSearchFilters from '../../../../components/reports/ReportSearchFilters';
import { EMPTY_REPORT_FILTERS, matchesReportFilters, hasActiveFilters } from '../../../../lib/report-search';
import ReportQrButton from '../../../../components/reports/ReportQrButton';
import ReportDetailsModal from '../../../../components/reports/ReportDetailsModal';
import { useOpenReportParam } from '../../../../hooks/useOpenReportParam';
import { fetchReportForModal } from '../../../../lib/notification-target';
import Portal from '../../../../components/common/Portal';
import CaseChain from '../../../../components/reports/CaseChain';

export default function ProvincialReportsPage() {
  const toast = useToast();
  const [incomingReports, setIncomingReports] = useState([]);
  const [reviewedReports, setReviewedReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const pollRef = useRef(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportDetail, setReportDetail] = useState(null);
  const [comments, setComments] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [searchFilters, setSearchFilters] = useState(EMPTY_REPORT_FILTERS);
  const [detailsReport, setDetailsReport] = useState(null);

  useEffect(() => {
    void fetchReports();

    // Skip the tick while this tab isn't visible — the `focus` listener below already
    // re-fetches once the user comes back, so a background tab doesn't keep hitting the DB.
    pollRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchReports({ silent: true });
    }, 15000);
    const onFocus = () => fetchReports({ silent: true });
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const fetchReports = async ({ silent } = {}) => {
    try {
      if (!silent) setLoading(true);
      const token = sessionStorage.getItem('token');
      const [inRes, outRes] = await Promise.all([
        axios.get('/api/reports?view=incoming', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/reports?view=outgoing', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setIncomingReports(inRes.data.reports || []);
      setReviewedReports(outRes.data.reports || []);
      // Clear a previous failure message once a later refresh succeeds.
      setError('');
    } catch (err) {
      if (isAuthError(err)) {
        clearInterval(pollRef.current);
        setSessionExpired(true);
        return;
      }
      if (!silent) setError('Failed to load reports');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const openReview = async (report) => {
    setSelectedReport(report);
    setComments('');
    try {
      const token = sessionStorage.getItem('token');
      const res = await axios.get(`/api/reports/${report.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReportDetail(res.data.report);
    } catch {
      setReportDetail(report);
    }
  };

  // Opened from a notification (?open=<id>): review it if it's still waiting here, else read-only.
  useOpenReportParam(async (id) => {
    const queued = incomingReports.find((r) => r.id === id);
    if (queued) {
      void openReview(queued);
      return;
    }
    try {
      setDetailsReport(await fetchReportForModal(id));
      toast.info('This report is no longer waiting for your review. Showing its current status.');
    } catch (err) {
      toast.error(err.message);
    }
  }, !loading);

  const closeReview = () => {
    setSelectedReport(null);
    setReportDetail(null);
    setComments('');
  };

  useEscapeKey(closeReview, !!selectedReport && !actionLoading);

  const handleApprove = async () => {
    if (!selectedReport) return;
    setActionLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      await axios.post(
        `/api/reports/${selectedReport.id}/approve`,
        { action: 'approve', remarks: comments || null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      closeReview();
      void fetchReports();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve report');
      // A 409 means another reviewer already acted on this report while the modal was open —
      // it's now showing stale data, so close it and refresh instead of leaving Approve/Return
      // enabled against a report that's already moved on.
      if (err.response?.status === 409) {
        closeReview();
        void fetchReports();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturn = async () => {
    if (!comments.trim()) {
      toast.error('Please enter correction comments before returning the report.');
      return;
    }
    setActionLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      await axios.post(
        `/api/reports/${selectedReport.id}/approve`,
        { action: 'reject', remarks: comments },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      closeReview();
      void fetchReports();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to return report');
      if (err.response?.status === 409) {
        closeReview();
        void fetchReports();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const parseAttachments = (attachments) => parseJsonField(attachments, []);

  const matchesSearch = (report) => matchesReportFilters(report, searchFilters);
  const search = hasActiveFilters(searchFilters);

  const filteredIncoming = incomingReports.filter(matchesSearch);
  const filteredReviewed = reviewedReports.filter(matchesSearch);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8">
      <PageHeader
        icon={ClipboardCheck}
        eyebrow="Provincial Chief IIS"
        title="Report Review"
        description="Fire incident reports forwarded from the municipalities for final review."
      />

      {sessionExpired && <SessionExpiredBanner />}

      <ReportSearchFilters filters={searchFilters} onChange={setSearchFilters} className="max-w-4xl" />

      {!sessionExpired && error && (
        <div className="alert alert-error">{error}</div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="mb-4 h-6 w-72 animate-pulse rounded bg-gray-200" />
            <TableSkeleton rows={4} columns={8} />
          </div>
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="mb-4 h-6 w-72 animate-pulse rounded bg-gray-200" />
            <TableSkeleton rows={3} columns={8} />
          </div>
        </div>
      ) : (
        <>
          {/* Fire Incident Reports — incoming from municipalities */}
          <section className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-gray-900 mb-4"><Flame className="w-5 h-5" /> Fire Incident Reports — For Review</h2>
            {filteredIncoming.length === 0 ? (
              <p className="text-gray-500">{search ? 'No reports match your search.' : 'No pending reports for review.'}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Municipality</th>
                      <th>Type</th>
                      <th>Reference #</th>
                      <th>Report Date</th>
                      <th>Submitted By</th>
                      <th>Status</th>
                      <th>Received At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIncoming.map((report, index) => (
                      <tr key={report.id} data-testid="report-row" className="row-fade-in" style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}>
                        <td className="font-semibold">{report.municipality?.name}</td>
                        <td>{report.reportType}</td>
                        <td>{report.incident?.referenceNumber || '-'}</td>
                        <td>{new Date(report.reportDate).toLocaleDateString()}</td>
                        <td>{report.submittedBy?.name}</td>
                        <td><StatusBadge status={report.status} /><TimelinessBadge report={report} className="mt-1" /></td>
                        <td className="text-sm text-gray-500">{formatDateTime(report.submittedAt)}</td>
                        <td>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => openReview(report)}
                              className="btn btn-primary"
                            >
                              Review
                            </button>
                            <ReportQrButton report={report} className="btn btn-secondary text-sm py-1 px-3" />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Already reviewed fire incident reports */}
          <section className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-gray-900 mb-4"><Flame className="w-5 h-5" /> Fire Incident Reports — Already Reviewed</h2>
            {filteredReviewed.length === 0 ? (
              <p className="text-gray-500">{search ? 'No reports match your search.' : 'No reviewed reports yet.'}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Municipality</th>
                      <th>Type</th>
                      <th>Reference #</th>
                      <th>Status</th>
                      <th>Returned To</th>
                      <th>Reviewed At</th>
                      <th>Comments</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReviewed.map((report, index) => (
                      <tr key={report.id} data-testid="report-row" className="row-fade-in" style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}>
                        <td className="font-semibold">{report.municipality?.name}</td>
                        <td>{report.reportType}</td>
                        <td>{report.incident?.referenceNumber || '-'}</td>
                        <td><StatusBadge status={report.status} /><TimelinessBadge report={report} className="mt-1" /></td>
                        <td>{report.status === 'RETURNED' ? (report.submittedBy?.name || '-') : '-'}</td>
                        <td className="text-sm text-gray-500">{report.reviewedAt ? formatDateTime(report.reviewedAt) : '-'}</td>
                        <td className="text-sm text-gray-600 max-w-xs truncate">{report.remarks || '-'}</td>
                        <td>
                          <div className="flex flex-wrap items-center gap-2">
                            <button onClick={() => openReview(report)} className="text-bfp-navy hover:underline text-sm">View</button>
                            <ReportQrButton report={report} className="btn btn-secondary text-sm py-1 px-3" />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Review Modal */}
      {selectedReport && (
        <Portal>
          <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4">
            <div className="modal-pop-in bg-white rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-4 sm:p-6 border-b">
                <h2 className="text-2xl font-semibold tracking-tight text-gray-900">Report Review</h2>
                <button onClick={closeReview} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
              </div>
  
              <div className="p-4 sm:p-6 space-y-6">
                {/* Report Meta */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4 text-sm">
                  <div><p className="text-gray-500">Municipality</p><p className="font-semibold">{reportDetail?.municipality?.name || selectedReport.municipality?.name}</p></div>
                  <div><p className="text-gray-500">Report Type</p><p className="font-semibold">{selectedReport.reportType}</p></div>
                  <div><p className="text-gray-500">Report Date</p><p className="font-semibold">{new Date(selectedReport.reportDate).toLocaleDateString()}</p></div>
                  <div><p className="text-gray-500">Status</p><StatusBadge status={selectedReport.status} /><TimelinessBadge report={selectedReport} className="mt-1" /></div>
                  <div><p className="text-gray-500">Submitted By</p><p className="font-semibold">{selectedReport.submittedBy?.name}</p></div>
                  <div><p className="text-gray-500">Submitted At</p><p className="font-semibold">{formatDateTime(selectedReport.submittedAt)}</p></div>
                  {reportDetail?.respondingOfficer && (
                    <div><p className="text-gray-500">Reporting Officer</p><p className="font-semibold">{reportDetail.respondingOfficer}</p></div>
                  )}
                  {reportDetail?.reportingOfficerRank && (
                    <div><p className="text-gray-500">Rank</p><p className="font-semibold">{reportDetail.reportingOfficerRank}</p></div>
                  )}
                </div>
  
                {/* Always-visible attachments list */}
                <div className="mt-3">
                  {(parseAttachments(reportDetail?.attachments).length || parseAttachments(selectedReport?.attachments).length) > 0 && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h3 className="font-semibold tracking-tight text-gray-900 mb-3">Attachments</h3>
                      <AttachmentList
                        attachments={
                          parseAttachments(reportDetail?.attachments).length
                            ? reportDetail?.attachments
                            : selectedReport?.attachments
                        }
                        reportId={selectedReport.id}
                        canAnnotate={selectedReport.status === 'SUBMITTED'}
                      />
                    </div>
                  )}
                </div>
  
                <ReportExtras report={reportDetail || selectedReport} />
  
                <CaseChain
                  reports={reportDetail?.caseReports}
                  currentId={selectedReport.id}
                  referenceNumber={reportDetail?.incident?.referenceNumber || selectedReport.incident?.referenceNumber}
                />

                {/* Incident info */}
                {reportDetail?.incident && (
                  <div className="bg-yellow-50 rounded-lg p-4">
                    <h3 className="font-semibold tracking-tight text-gray-900 mb-2">Incident Details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div><p className="text-gray-500">Reference</p><p className="font-semibold">{reportDetail.incident.referenceNumber}</p></div>
                      <div><p className="text-gray-500">Category</p><p className="font-semibold">{reportDetail.incident.generalCategory}</p></div>
                      <div><p className="text-gray-500">Status</p><p className="font-semibold">{reportDetail.incident.status}</p></div>
                    </div>
                  </div>
                )}
  
  
  
                {/* Previous remarks */}
                {reportDetail?.remarks && (
                  <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded">
                    <p className="text-sm font-semibold text-red-700">Previous Remarks</p>
                    <p className="text-sm text-red-600 mt-1">{reportDetail.remarks}</p>
                  </div>
                )}
  
                {/* Comments box — always visible so reviewer can comment at any time */}
                <div>
                  <label className="form-label" htmlFor="provincial-review-correction-comments-required">Correction Comments <span className="text-gray-400 font-normal">(required when returning)</span></label>
                  <textarea id="provincial-review-correction-comments-required"
                    className="form-textarea w-full"
                    rows={6}
                    placeholder="Enter corrections or notes here..."
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                  />
                </div>
  
  
              </div>
  
              {/* Action Buttons — show for SUBMITTED status */}
              <div className="flex flex-wrap gap-3 justify-end p-4 sm:p-6 border-t bg-gray-50">
                <ReportQrButton key={selectedReport.id} report={reportDetail || selectedReport} className="btn btn-secondary mr-auto" />
                <button onClick={closeReview} className="btn btn-secondary" disabled={actionLoading}>Cancel</button>
                {selectedReport.status === 'SUBMITTED' && (
                  <>
                    <button onClick={handleReturn} disabled={actionLoading} className="btn btn-danger">
                      {actionLoading ? 'Processing...' : 'Return'}
                    </button>
                    <button onClick={handleApprove} disabled={actionLoading} className="btn btn-success">
                      {actionLoading ? 'Processing...' : 'Approve'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </Portal>
      )}

      {detailsReport && (
        <ReportDetailsModal report={detailsReport} onClose={() => setDetailsReport(null)} />
      )}
    </div>
  );
}
