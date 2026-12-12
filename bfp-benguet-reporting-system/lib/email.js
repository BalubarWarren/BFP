import nodemailer from 'nodemailer';
import { TEXT_BLAST_BLUE, TEXT_BLAST_HIGHLIGHT } from './text-blast.js';

// Sent through a Gmail account's SMTP (free, ~500 emails/day) using a Google App Password —
// no owned domain required, unlike Resend. GMAIL_APP_PASSWORD is the 16-char App Password,
// not the account's normal password.
const GMAIL_USER = process.env.GMAIL_USER;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');

// Pooled so a notification fanned out to many recipients at once (e.g. a text blast) reuses a
// few SMTP connections instead of opening one per email, which Gmail throttles.
const transporter =
  GMAIL_USER && GMAIL_APP_PASSWORD
    ? nodemailer.createTransport({
        service: 'gmail',
        secure: true,
        pool: true,
        maxConnections: 3,
        auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
      })
    : null;

const FROM = `FireTrack Benguet <${GMAIL_USER}>`;

// VERCEL_PROJECT_PRODUCTION_URL is set automatically by Vercel at runtime, so links in emails
// point at the live site even when NEXT_PUBLIC_API_URL is missing or stale (see ReportQrModal.jsx).
export const APP_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

// Names, remarks and text-blast messages are typed by users — escape them so they can't inject
// HTML (fake links, hidden content) into an email that looks like it came from the system.
const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Fails silently (logs only) — a broken email provider must never break the report/notification
// flow it's attached to, since email is a notification channel, not the source of truth.
// `bcc` sends one message to many recipients without exposing their addresses to each other.
// Never throws; resolves true when Gmail accepted the email, false when it wasn't sent.
export async function sendEmail({ to, bcc, subject, html }) {
  const recipients = to || (bcc && bcc.join(', '));
  if (!transporter) {
    console.warn(`[email] GMAIL_USER / GMAIL_APP_PASSWORD not set — skipping email "${subject}" to ${recipients}`);
    return false;
  }
  if (!to && !bcc?.length) return false;

  try {
    await transporter.sendMail({ from: FROM, subject, html, ...(to ? { to } : { to: FROM, bcc }) });
    return true;
  } catch (error) {
    console.error(`[email] Failed to send "${subject}" to ${recipients}:`, error);
    return false;
  }
}

const layout = (bodyHtml) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #1a1a1a;">
    <div style="background: #1A2B4A; padding: 20px 24px; border-radius: 8px 8px 0 0;">
      <span style="color: #D4AF37; font-size: 12px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase;">
        FireTrack
      </span>
      <h1 style="color: #fff; font-size: 18px; margin: 4px 0 0;">Fire Incident Report Tracking System</h1>
    </div>
    <div style="border: 1px solid #e5e7eb; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
      ${bodyHtml}
    </div>
  </div>
`;

export function welcomeAccountEmail({ name, email, password, roleLabel }) {
  return {
    subject: 'Your FireTrack account',
    html: layout(`
      <p>Hi ${escapeHtml(name)},</p>
      <p>An administrator has created an account for you on FireTrack, the BFP Benguet fire incident report tracking system.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 4px 0; color: #6b7280;">Role</td><td style="padding: 4px 0; font-weight: bold;">${escapeHtml(roleLabel)}</td></tr>
        <tr><td style="padding: 4px 0; color: #6b7280;">Email</td><td style="padding: 4px 0; font-weight: bold;">${escapeHtml(email)}</td></tr>
        <tr><td style="padding: 4px 0; color: #6b7280;">Temporary Password</td><td style="padding: 4px 0; font-weight: bold;">${escapeHtml(password)}</td></tr>
      </table>
      <p>Please log in and change your password as soon as possible.</p>
      <p><a href="${APP_URL}/login" style="display: inline-block; background: #CC0000; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">Log In</a></p>
      <p style="color: #9ca3af; font-size: 12px; margin-top: 24px;">If you weren't expecting this account, please contact your administrator.</p>
    `),
  };
}

// A text blast's formatted lines (lib/text-blast.js), styled like the in-app view
// (components/common/TextBlastContent.jsx). Only the three known styles are ever emitted, and all
// text is escaped.
const textBlastRunCss = (run) =>
  [
    run.b && 'font-weight: bold;',
    run.c === 'blue' && `color: ${TEXT_BLAST_BLUE};`,
    run.h && `background: ${TEXT_BLAST_HIGHLIGHT};`,
  ].filter(Boolean).join(' ');

function textBlastLinesHtml(lines) {
  if (!lines?.length) return '';
  const rows = lines
    .map((line) => {
      const runs = line.map((run) => `<span style="${textBlastRunCss(run)}">${escapeHtml(run.t)}</span>`).join('');
      return `<div style="margin: 2px 0; min-height: 1em;">${runs || '&nbsp;'}</div>`;
    })
    .join('');
  return `<div style="background: #f9fafb; border: 1px solid #e5e7eb; padding: 12px; border-radius: 6px; margin: 12px 0; white-space: pre-wrap;">${rows}</div>`;
}

export function notificationEmail({ message, lines, reportUrl }) {
  return {
    subject: 'FireTrack — New Notification',
    html: layout(`
      <p>${escapeHtml(message)}</p>
      ${textBlastLinesHtml(lines)}
      ${reportUrl ? `<p><a href="${reportUrl}" style="display: inline-block; background: #1A2B4A; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">View in System</a></p>` : ''}
      <p style="color: #9ca3af; font-size: 12px; margin-top: 24px;">You're receiving this because you have an account on FireTrack, the BFP Benguet fire incident report tracking system.</p>
    `),
  };
}

export function passwordResetCodeEmail({ name, code, minutes }) {
  return {
    subject: `FireTrack password reset code: ${code}`,
    html: layout(`
      <p>Hi ${escapeHtml(name)},</p>
      <p>Someone asked to reset the password for your FireTrack account. Enter this code on the login page:</p>
      <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">${escapeHtml(code)}</p>
      <p>The code expires in ${minutes} minutes and can only be used once.</p>
      <p style="color: #9ca3af; font-size: 12px; margin-top: 24px;">If you didn't ask for this, you can ignore this email — your password stays the same. Never share this code with anyone, including BFP staff.</p>
    `),
  };
}

export function passwordChangedEmail({ name }) {
  return {
    subject: 'Your FireTrack password was changed',
    html: layout(`
      <p>Hi ${escapeHtml(name)},</p>
      <p>The password for your FireTrack account was just reset using a code sent to this email address.</p>
      <p><a href="${APP_URL}/login" style="display: inline-block; background: #1A2B4A; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">Log In</a></p>
      <p style="color: #9ca3af; font-size: 12px; margin-top: 24px;">If this wasn't you, contact your administrator right away.</p>
    `),
  };
}
