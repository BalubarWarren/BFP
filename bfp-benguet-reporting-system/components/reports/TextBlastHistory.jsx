'use client';

import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Eye, MessageSquare } from 'lucide-react';
import Portal from '../common/Portal';
import TableSkeleton from '../common/TableSkeleton';
import TextBlastContent from '../common/TextBlastContent';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { formatDateTime } from '../../lib/utils';
import { NOTIFICATIONS_CHANGED_EVENT } from '../../lib/constants';
import { lineText } from '../../lib/text-blast';
import ModalCloseArea from '../common/ModalCloseArea';

const ROLE_TITLES = {
  MUNICIPAL_FIRE_MARSHAL: 'Municipal Fire Marshal',
  MUNICIPAL_CHIEF_IIS: 'Municipal Chief IIS',
  PROVINCIAL_CHIEF_IIS: 'Provincial Chief IIS',
};

const authHeaders = () => ({ Authorization: `Bearer ${sessionStorage.getItem('token')}` });

// First non-empty line, for the one-line preview in the list.
const preview = (lines) => {
  const first = (lines || []).map(lineText).find((text) => text.trim());
  return first ? first.trim() : 'No message content';
};

// "Text blast from Juan Dela Cruz (Mankayan)." -> "Juan Dela Cruz (Mankayan)"
const senderOf = (from) => String(from || '').replace(/^Text blast from\s+/i, '').replace(/\.$/, '') || 'Unknown';

const toWhom = (blast) =>
  blast.recipientRoles.length ? blast.recipientRoles.map((role) => ROLE_TITLES[role] || role).join(', ') : '-';

// The list of text blasts the signed-in user received (mode="received", for the Fire Marshal and
// the Chief IIS roles) or sent (mode="sent", for investigators), newest first. Each row shows a
// one-line preview; View opens the full, formatted message. Opening an unread received blast
// marks its notification read, so the bell's count goes down too.
export default function TextBlastHistory({ mode = 'received' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState(null);
  useEscapeKey(() => setViewing(null), !!viewing);

  const load = useCallback(async () => {
    try {
      const res = await axios.get('/api/reports/text-blast', { headers: authHeaders() });
      setItems((mode === 'sent' ? res.data.sent : res.data.received) || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load text blasts.');
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void load();
    // A blast just sent from this page (or received while it's open) shows up without a reload.
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, load);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, load);
  }, [load]);

  const open = async (item) => {
    setViewing(item);
    if (mode !== 'received' || item.isRead) return;
    setItems((current) => current.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)));
    try {
      await axios.patch('/api/notifications', { notificationId: item.id, isRead: true }, { headers: authHeaders() });
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
    } catch {
      // Still readable; it just stays unread in the bell.
    }
  };

  if (loading) return <TableSkeleton rows={4} columns={4} />;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <MessageSquare className="h-6 w-6 text-gray-300" />
        <p className="text-sm text-gray-500">{mode === 'sent' ? 'You haven’t sent any text blasts yet.' : 'No text blasts received yet.'}</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>{mode === 'sent' ? 'Sent' : 'Received'}</th>
              <th>{mode === 'sent' ? 'Sent To' : 'From'}</th>
              <th>Message</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className={mode === 'received' && !item.isRead ? 'bg-blue-50/40' : ''}>
                <td className="text-sm whitespace-nowrap">
                  {formatDateTime(item.createdAt)}
                  {mode === 'received' && !item.isRead && (
                    <span className="block text-xs font-semibold text-blue-600">New</span>
                  )}
                </td>
                <td className="text-sm">
                  {mode === 'sent' ? (
                    <>
                      {toWhom(item)}
                      {item.recipientCount != null && (
                        <span className="block text-xs text-gray-500">{item.recipientCount} recipient{item.recipientCount === 1 ? '' : 's'}</span>
                      )}
                    </>
                  ) : (
                    <span className="font-semibold">{senderOf(item.from)}</span>
                  )}
                </td>
                <td className="text-sm text-gray-700">
                  <span className="block max-w-xs truncate">{item.lines ? preview(item.lines) : 'Message not available'}</span>
                </td>
                <td>
                  <button onClick={() => open(item)} className="btn btn-secondary flex items-center gap-1">
                    <Eye className="w-4 h-4" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {viewing && (
        <Portal>
          <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4">
            <ModalCloseArea onClose={() => setViewing(null)} />
            <div className="relative modal-pop-in bg-white rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-4 sm:p-6 border-b">
                <h2 className="text-2xl font-semibold tracking-tight text-gray-900">Text Blast</h2>
                <button onClick={() => setViewing(null)} className="text-gray-400 hover:text-gray-600 text-2xl" aria-label="Close">&times;</button>
              </div>
              <div className="p-4 sm:p-6 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-500">{mode === 'sent' ? 'Sent To' : 'From'}</p>
                    <p className="font-semibold">{mode === 'sent' ? toWhom(viewing) : senderOf(viewing.from)}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">{mode === 'sent' ? 'Sent' : 'Received'}</p>
                    <p>{formatDateTime(viewing.createdAt)}</p>
                  </div>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Message</p>
                  {viewing.lines?.length ? (
                    <TextBlastContent lines={viewing.lines} className="rounded-md bg-gray-50 p-3 text-gray-800" />
                  ) : (
                    <p className="rounded-md bg-gray-50 p-3 text-gray-500">The content of this text blast is not available.</p>
                  )}
                </div>
              </div>
              <div className="flex justify-end p-4 sm:p-6 border-t">
                <button onClick={() => setViewing(null)} className="btn btn-primary">Close</button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
}
