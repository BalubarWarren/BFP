'use client';

import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Users, MessageSquare, ClipboardList, CalendarDays, AlertTriangle, Eye } from 'lucide-react';
import PageHeader from '../../../../../components/common/PageHeader';
import SessionExpiredBanner from '../../../../../components/common/SessionExpiredBanner';
import TableSkeleton from '../../../../../components/common/TableSkeleton';
import { useToast } from '../../../../../components/common/ToastProvider';
import { useEscapeKey } from '../../../../../hooks/useEscapeKey';
import { formatDateTime, isAuthError } from '../../../../../lib/utils';
import { ASSIGNABLE_REPORT_TYPES } from '../../../../../lib/constants';
import { DirectiveStatusBadge, directiveTitle, isOverdue } from '../../../../../components/directives/DirectiveBadges';
import DutyBadge, { DutyWeek } from '../../../../../components/duty/DutyBadge';
import DutyScheduleModal from '../../../../../components/duty/DutyScheduleModal';
import UserAvatar from '../../../../../components/common/UserAvatar';
import { DUTY, DUTY_LABELS, DUTY_SORT, describeSchedule, formatDutyDate } from '../../../../../lib/duty';
import Portal from '../../../../../components/common/Portal';
import ModalCloseArea from '../../../../../components/common/ModalCloseArea';

const timeAgo = (date) => {
  if (!date) return 'Never signed in';
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return formatDateTime(date);
};

const emptyForm = { kind: 'MESSAGE', reportType: 'SPOT_INVESTIGATION', dueAt: '', message: '' };

// Off duty, on leave or unavailable today — assigning work needs an explicit "assign anyway".
const notOnDuty = (duty) => duty && ![DUTY.ON_DUTY, DUTY.NO_SCHEDULE].includes(duty.status);

// The line under the duty badge: why they're in that state, or when they're next on.
function dutyDetail(investigator) {
  const { duty, nextDuty } = investigator;
  if (!duty) return '';
  if (duty.source === 'self') {
    const until = duty.until ? `until ${formatDutyDate(duty.until)}` : '';
    return [duty.status === DUTY.ON_DUTY ? 'Called in' : 'Set by investigator', until, duty.note && `"${duty.note}"`].filter(Boolean).join(' · ');
  }
  if (duty.status === DUTY.OFF_DUTY) return nextDuty ? `Next duty: ${formatDutyDate(nextDuty)}` : 'No duty in the next 2 weeks';
  if (duty.status === DUTY.ON_DUTY) return describeSchedule(investigator.dutySchedule);
  return '';
}

export default function MarshalTeamPage() {
  const toast = useToast();
  const [investigators, setInvestigators] = useState([]);
  const [directives, setDirectives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [sending, setSending] = useState(false);
  const [filterRecipient, setFilterRecipient] = useState('');
  const [scheduleTarget, setScheduleTarget] = useState(null);
  // The sent message/assignment open in the View pop-up (the table only lists them; the full
  // message and reply are read here so long texts don't stretch the table).
  const [viewing, setViewing] = useState(null);
  // Set when sending an assignment to someone not on duty — the marshal must tick "assign anyway".
  const [dutyWarning, setDutyWarning] = useState(null);
  const [confirmNotOnDuty, setConfirmNotOnDuty] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    void fetchData();
    // Same visible-tab polling as the review dashboards, so "online" dots and investigator replies
    // stay current without a manual refresh.
    pollRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchData({ silent: true });
    }, 30000);
    const onFocus = () => fetchData({ silent: true });
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const fetchData = async ({ silent } = {}) => {
    try {
      if (!silent) setLoading(true);
      const headers = { Authorization: `Bearer ${sessionStorage.getItem('token')}` };
      const [teamRes, directivesRes] = await Promise.all([
        axios.get('/api/team', { headers }),
        axios.get('/api/directives', { headers }),
      ]);
      setInvestigators(teamRes.data.investigators || []);
      setDirectives(directivesRes.data.directives || []);
      setError('');
    } catch (err) {
      if (isAuthError(err)) {
        clearInterval(pollRef.current);
        setSessionExpired(true);
        return;
      }
      if (!silent) setError('Failed to load investigators');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const openCompose = (investigator, kind) => {
    setTarget(investigator);
    setForm({ ...emptyForm, kind });
    setDutyWarning(notOnDuty(investigator.duty) ? { duty: investigator.duty, nextDuty: investigator.nextDuty } : null);
    setConfirmNotOnDuty(false);
  };

  const closeCompose = () => {
    setTarget(null);
    setForm(emptyForm);
    setDutyWarning(null);
    setConfirmNotOnDuty(false);
  };

  useEscapeKey(closeCompose, !!target && !sending);
  useEscapeKey(() => setViewing(null), !!viewing);

  const handleSend = async () => {
    if (!target) return;
    if (!form.message.trim()) {
      toast.error(form.kind === 'ASSIGNMENT' ? 'Please enter instructions for this assignment.' : 'Message is required');
      return;
    }
    if (form.kind === 'ASSIGNMENT' && dutyWarning && !confirmNotOnDuty) {
      toast.error(`Tick "Assign anyway" to assign work to someone who isn't on duty.`);
      return;
    }
    setSending(true);
    try {
      await axios.post(
        '/api/directives',
        {
          kind: form.kind,
          recipientId: target.id,
          message: form.message,
          reportType: form.kind === 'ASSIGNMENT' ? form.reportType : null,
          // datetime-local has no zone; converting here sends the marshal's local time as UTC.
          dueAt: form.kind === 'ASSIGNMENT' && form.dueAt ? new Date(form.dueAt).toISOString() : null,
          confirmNotOnDuty: form.kind === 'ASSIGNMENT' && confirmNotOnDuty,
        },
        { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } }
      );
      toast.success(form.kind === 'ASSIGNMENT' ? `Report assigned to ${target.name}.` : `Message sent to ${target.name}.`);
      closeCompose();
      void fetchData({ silent: true });
    } catch (err) {
      // Their duty status changed since this page loaded — show the warning and ask again.
      if (err.response?.data?.code === 'RECIPIENT_NOT_ON_DUTY') {
        setDutyWarning({ duty: err.response.data.duty, nextDuty: err.response.data.nextDuty });
        setConfirmNotOnDuty(false);
        void fetchData({ silent: true });
      } else {
        toast.error(err.response?.data?.error || 'Failed to send');
      }
    } finally {
      setSending(false);
    }
  };

  const handleCancel = async (directive) => {
    try {
      await axios.patch(
        `/api/directives/${directive.id}`,
        { status: 'CANCELLED' },
        { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } }
      );
      toast.success('Directive cancelled.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel');
    } finally {
      void fetchData({ silent: true });
    }
  };

  const visibleInvestigators = investigators
    .filter((investigator) => showInactive || investigator.isActive)
    // Who can take work today first (on duty), then online, then most recently seen.
    .sort((a, b) => (Number(!a.isActive) - Number(!b.isActive))
      || ((DUTY_SORT[a.duty?.status] ?? 9) - (DUTY_SORT[b.duty?.status] ?? 9))
      || (b.isOnline - a.isOnline)
      || (new Date(b.lastSeenAt || 0) - new Date(a.lastSeenAt || 0)));
  const onlineCount = investigators.filter((investigator) => investigator.isOnline).length;
  const onDutyCount = investigators.filter((investigator) => investigator.isActive && investigator.duty?.status === DUTY.ON_DUTY).length;
  const activeCount = investigators.filter((investigator) => investigator.isActive).length;
  const filteredDirectives = filterRecipient
    ? directives.filter((directive) => String(directive.recipientId) === filterRecipient)
    : directives;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8">
      <PageHeader
        icon={Users}
        eyebrow="Municipal Fire Marshal"
        title="My Investigators"
        description="See who is on duty today, set each investigator's duty schedule, and send messages or assign reports. Investigators are notified in-app and by email, and their replies show up below."
      />

      {sessionExpired && <SessionExpiredBanner />}

      {!sessionExpired && error && (
        <div className="alert alert-error">{error}</div>
      )}

      {loading ? (
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
          <TableSkeleton rows={4} columns={5} />
        </div>
      ) : (
        <>
          <section className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-gray-900">Investigators</h2>
                <p className="text-sm text-gray-500">
                  <span className="font-semibold text-green-700">{onDutyCount} on duty today</span> · {onlineCount} online now · {activeCount} active account{activeCount === 1 ? '' : 's'}
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
                Show deactivated accounts
              </label>
            </div>

            {visibleInvestigators.length === 0 ? (
              <p className="text-gray-600">No investigator accounts in your municipality yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Investigator</th>
                      <th>Duty Today</th>
                      <th>Online</th>
                      <th>Open Orders</th>
                      <th>Reports Needing Action</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleInvestigators.map((investigator) => (
                      <tr key={investigator.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <UserAvatar user={investigator} size={36} />
                            <div className="min-w-0">
                              <p className="font-semibold">{investigator.rank ? `${investigator.rank} ` : ''}{investigator.name}</p>
                              <p className="text-xs text-gray-500">{investigator.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="min-w-[13rem]">
                          {!investigator.isActive ? (
                            <span className="text-sm text-gray-400">Deactivated</span>
                          ) : (
                            <div className="space-y-1.5">
                              <DutyBadge status={investigator.duty?.status} />
                              {dutyDetail(investigator) && <p className="text-xs text-gray-600">{dutyDetail(investigator)}</p>}
                              <DutyWeek days={investigator.dutyWeek} />
                            </div>
                          )}
                        </td>
                        <td>
                          {investigator.isActive && (
                            <span className="flex items-center gap-2 text-sm whitespace-nowrap">
                              <span className={`h-2.5 w-2.5 rounded-full ${investigator.isOnline ? 'bg-bfp-green' : 'bg-gray-300'}`} />
                              {investigator.isOnline ? 'Online' : timeAgo(investigator.lastSeenAt)}
                            </span>
                          )}
                        </td>
                        <td>{investigator.openDirectives}</td>
                        <td>{investigator.reportsNeedingAction}</td>
                        <td>
                          {investigator.isActive && (
                            <div className="flex flex-wrap gap-2">
                              <button onClick={() => openCompose(investigator, 'MESSAGE')} className="btn btn-secondary flex items-center gap-1">
                                <MessageSquare className="w-4 h-4" /> Message
                              </button>
                              <button onClick={() => openCompose(investigator, 'ASSIGNMENT')} className="btn btn-primary flex items-center gap-1">
                                <ClipboardList className="w-4 h-4" /> Assign Report
                              </button>
                              <button onClick={() => setScheduleTarget(investigator)} className="btn btn-secondary flex items-center gap-1">
                                <CalendarDays className="w-4 h-4" /> Schedule
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <h2 className="text-xl font-semibold tracking-tight text-gray-900">Sent Messages &amp; Assignments</h2>
              <div className="w-60">
                <label className="form-label" htmlFor="team-investigator">Investigator</label>
                <select id="team-investigator" className="form-select w-full" value={filterRecipient} onChange={(e) => setFilterRecipient(e.target.value)}>
                  <option value="">All investigators</option>
                  {investigators.map((investigator) => (
                    <option key={investigator.id} value={investigator.id}>{investigator.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredDirectives.length === 0 ? (
              <p className="text-gray-600">Nothing sent yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Sent</th>
                      <th>To</th>
                      <th>Type</th>
                      <th>Due</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDirectives.map((directive) => (
                      <tr key={directive.id}>
                        <td className="text-sm whitespace-nowrap">{formatDateTime(directive.createdAt)}</td>
                        <td>{directive.recipient?.name}</td>
                        <td className="font-semibold whitespace-nowrap">{directiveTitle(directive)}</td>
                        <td className={`text-sm whitespace-nowrap ${isOverdue(directive) ? 'text-bfp-red font-semibold' : ''}`}>
                          {directive.dueAt ? formatDateTime(directive.dueAt) : '-'}
                          {isOverdue(directive) && <span className="block text-xs">Overdue</span>}
                        </td>
                        <td>
                          <DirectiveStatusBadge status={directive.status} />
                          {directive.response && <span className="block text-xs text-gray-500 mt-1">Replied</span>}
                        </td>
                        <td>
                          <div className="flex items-center gap-3">
                            <button onClick={() => setViewing(directive)} className="btn btn-secondary flex items-center gap-1">
                              <Eye className="w-4 h-4" /> View
                            </button>
                            {['PENDING', 'ACKNOWLEDGED'].includes(directive.status) && (
                              <button onClick={() => handleCancel(directive)} className="text-sm text-bfp-red hover:underline">Cancel</button>
                            )}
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

      {viewing && (
        <Portal>
          <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4">
            <ModalCloseArea onClose={() => setViewing(null)} />
            <div className="relative modal-pop-in bg-white rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-4 sm:p-6 border-b">
                <h2 className="text-2xl font-semibold tracking-tight text-gray-900">{directiveTitle(viewing)}</h2>
                <button onClick={() => setViewing(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
              </div>
              <div className="p-4 sm:p-6 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-gray-500">To</p><p className="font-semibold">{viewing.recipient?.name || '-'}</p></div>
                  <div><p className="text-gray-500">Status</p><DirectiveStatusBadge status={viewing.status} /></div>
                  <div><p className="text-gray-500">Sent</p><p>{formatDateTime(viewing.createdAt)}</p></div>
                  <div>
                    <p className="text-gray-500">Due</p>
                    <p className={isOverdue(viewing) ? 'text-bfp-red font-semibold' : ''}>
                      {viewing.dueAt ? formatDateTime(viewing.dueAt) : '-'}{isOverdue(viewing) ? ' (Overdue)' : ''}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">{viewing.kind === 'ASSIGNMENT' ? 'Instructions' : 'Message'}</p>
                  <p className="whitespace-pre-line rounded-md bg-gray-50 p-3 text-gray-800">{viewing.message || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Reply</p>
                  <p className="whitespace-pre-line rounded-md bg-gray-50 p-3 text-gray-800">{viewing.response || 'No reply yet.'}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2 p-4 sm:p-6 border-t">
                {['PENDING', 'ACKNOWLEDGED'].includes(viewing.status) && (
                  <button onClick={() => { void handleCancel(viewing); setViewing(null); }} className="btn btn-secondary text-bfp-red">Cancel {viewing.kind === 'ASSIGNMENT' ? 'Assignment' : 'Message'}</button>
                )}
                <button onClick={() => setViewing(null)} className="btn btn-primary">Close</button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {target && (
        <Portal>
          <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4">
            <div className="modal-pop-in bg-white rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-4 sm:p-6 border-b">
                <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
                  {form.kind === 'ASSIGNMENT' ? 'Assign Report' : 'Send Message'}
                </h2>
                <button onClick={closeCompose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
              </div>
  
              <div className="p-6 space-y-4">
                <p className="text-sm text-gray-600">
                  To: <span className="font-semibold text-gray-900">{target.rank ? `${target.rank} ` : ''}{target.name}</span>
                </p>
  
                {form.kind === 'ASSIGNMENT' && dutyWarning && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold text-amber-800">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                      {target.name} is {DUTY_LABELS[dutyWarning.duty.status].toLowerCase()} today
                      {dutyWarning.duty.until ? ` (until ${formatDutyDate(dutyWarning.duty.until)})` : ''}.
                    </p>
                    {dutyWarning.duty.note && <p className="mt-1 text-amber-800">Reason: &ldquo;{dutyWarning.duty.note}&rdquo;</p>}
                    <p className="mt-1 text-gray-700">
                      {dutyWarning.nextDuty
                        ? `Their next duty day is ${formatDutyDate(dutyWarning.nextDuty)}. `
                        : ''}
                      Consider assigning someone who is on duty.
                    </p>
                    <label className="mt-2 flex items-center gap-2 font-medium text-gray-800">
                      <input type="checkbox" checked={confirmNotOnDuty} onChange={(e) => setConfirmNotOnDuty(e.target.checked)} />
                      Assign anyway — they will see it when they next open FireTrack
                    </label>
                  </div>
                )}
  
                <div className="segmented" role="group" aria-label="Directive type">
                  {['MESSAGE', 'ASSIGNMENT'].map((kind) => (
                    <button
                      key={kind}
                      onClick={() => setForm({ ...form, kind })}
                      type="button" aria-pressed={form.kind === kind} className="segmented-item"
                    >
                      {kind === 'ASSIGNMENT' ? 'Assign Report' : 'Message'}
                    </button>
                  ))}
                </div>
  
                {form.kind === 'ASSIGNMENT' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="form-label" htmlFor="team-report-to-prepare">Report to prepare</label>
                      <select id="team-report-to-prepare" className="form-select w-full" value={form.reportType} onChange={(e) => setForm({ ...form, reportType: e.target.value })}>
                        {Object.entries(ASSIGNABLE_REPORT_TYPES).map(([value, { label }]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="form-label" htmlFor="team-due-optional">Due <span className="text-gray-400 font-normal">(optional)</span></label>
                      <input id="team-due-optional" type="datetime-local" className="form-input w-full" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
                    </div>
                  </div>
                )}
  
                <div>
                  <label className="form-label" htmlFor="team-message">{form.kind === 'ASSIGNMENT' ? 'Instructions' : 'Message'}</label>
                  <textarea id="team-message"
                    className="form-textarea w-full"
                    rows={5}
                    maxLength={2000}
                    placeholder={form.kind === 'ASSIGNMENT'
                      ? 'e.g. Conduct the spot investigation for the fire at Brgy. Poblacion this morning (Ref. BFP-BEN-2026-014).'
                      : 'Type your message or order...'}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </div>
              </div>
  
              <div className="flex flex-wrap gap-3 justify-end p-4 sm:p-6 border-t bg-gray-50">
                <button onClick={closeCompose} className="btn btn-secondary" disabled={sending}>Cancel</button>
                <button
                  onClick={handleSend}
                  className="btn btn-primary"
                  disabled={sending || (form.kind === 'ASSIGNMENT' && dutyWarning && !confirmNotOnDuty)}
                >
                  {sending ? 'Sending...' : form.kind === 'ASSIGNMENT' ? 'Assign' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {scheduleTarget && (
        <DutyScheduleModal
          investigator={scheduleTarget}
          onClose={() => setScheduleTarget(null)}
          onSaved={() => {
            toast.success(`Duty schedule saved for ${scheduleTarget.name}.`);
            setScheduleTarget(null);
            void fetchData({ silent: true });
          }}
        />
      )}
    </div>
  );
}
