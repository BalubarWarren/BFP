import axios from 'axios';
import { getToken } from './session';

// Signing out clears the session and then loads the login page. A dashboard request still in
// flight at that moment is cancelled by the browser. Firefox reports that cancelled request as a
// failed request, so the page's own error handler logged "Error fetching ..." (Edge stays quiet).
// A request that failed with no answer from the server after the session is already gone is one
// of those: it is left unsettled, so no handler logs it or shows an error while the page leaves.
// Errors during a session, and 401/403 answers, are passed on exactly as before.
if (typeof window !== 'undefined' && !window.__fireTrackIgnoreAfterSignOut) {
  window.__fireTrackIgnoreAfterSignOut = true;
  axios.interceptors.response.use(undefined, (error) => {
    const noAnswer = !error?.response;
    let signedOut = false;
    try { signedOut = !getToken(); } catch { /* storage unavailable */ }
    if (noAnswer && signedOut) return new Promise(() => {});
    return Promise.reject(error);
  });
}
