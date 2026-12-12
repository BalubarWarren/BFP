import { PrismaClient } from '@prisma/client';
import { sendEmail, notificationEmail, APP_URL } from './email.js';
import { textBlastLinesFromPayload } from './text-blast.js';
import { IN_APP_ONLY_NOTIFICATION_TYPES } from './constants.js';

// On Vercel every concurrently running function instance gets its own PrismaClient, and Prisma's
// default pool opens several connections per instance (num_cpus * 2 + 1). With the dashboards
// polling, that quickly exceeds Supabase's connection cap, after which *every* query fails and
// every API route 500s. Serverless instances each handle one request at a time, so one connection
// apiece is enough (the Prisma-recommended setting for serverless). An explicit connection_limit
// already in DATABASE_URL is left alone. Supabase's transaction pooler (port 6543) additionally
// needs pgbouncer=true, since it can't hold the prepared statements Prisma uses by default.
function serverlessDatabaseUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw || !process.env.VERCEL) return undefined;
  try {
    const url = new URL(raw);
    if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '1');
    if (!url.searchParams.has('pool_timeout')) url.searchParams.set('pool_timeout', '20');
    if (url.port === '6543' && !url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer', 'true');
    return url.toString();
  } catch {
    return undefined;
  }
}

function createPrismaClient() {
  if (process.env.NODE_ENV === 'production') {
    const url = serverlessDatabaseUrl();
    return new PrismaClient(url ? { datasources: { db: { url } } } : undefined);
  }
  // In development, reuse one client across hot reloads.
  global.prisma ??= new PrismaClient();
  return global.prisma;
}

const prisma = createPrismaClient();

// Every in-app Notification is also delivered as a real email, so this hooks the one place
// notifications are written rather than adding an email call at each of the many call sites
// that create them (report submit/approve/return/overdue-check/text-blast, etc).

// Text-blast notifications store a JSON payload in `message` (see POST /api/reports/text-blast
// and parseNotificationMessage in components/common/Header.jsx) — unpack it so the email shows
// the actual text instead of raw JSON.
const readableNotification = (message) => {
  try {
    const payload = JSON.parse(message);
    if (payload?.kind === 'TEXT_BLAST') {
      return { message: payload.message || 'Text blast received.', lines: textBlastLinesFromPayload(payload) };
    }
  } catch {
    // Plain-text notification.
  }
  return { message, lines: [] };
};

// One recipient lookup for the whole batch, and one email per distinct message (recipients in
// BCC) — a text blast or report fan-out used to do a query plus a separate SMTP send per
// recipient while the user's request waited, which on Vercel's function time limit could time
// the request out after the data was already saved.
// Resolves to { emailed, failed }: how many recipients' emails Gmail accepted, and how many didn't
// go out (send error, or email not configured).
async function emailNotifications(client, notifications) {
  const userIds = [...new Set(notifications.map((data) => data.userId))];
  const users = await client.user.findMany({
    where: { id: { in: userIds }, isActive: true },
    select: { id: true, email: true },
  });
  const emailById = new Map(users.map((user) => [user.id, user.email]));

  const byMessage = new Map();
  for (const data of notifications) {
    const email = emailById.get(data.userId);
    if (!email) continue;
    if (!byMessage.has(data.message)) byMessage.set(data.message, new Set());
    byMessage.get(data.message).add(email);
  }

  const results = await Promise.all(
    [...byMessage].map(async ([rawMessage, emails]) => {
      const { message, lines } = readableNotification(rawMessage);
      // The site root sends a signed-in user to their own role's dashboard (reviewers don't
      // use /municipal/reports), so it's the one link that works for every recipient.
      const { subject, html } = notificationEmail({ message, lines, reportUrl: APP_URL });
      const recipients = [...emails];
      const sent = recipients.length === 1
        ? await sendEmail({ to: recipients[0], subject, html })
        : await sendEmail({ bcc: recipients, subject, html });
      return { count: recipients.length, sent };
    })
  );

  return results.reduce(
    (totals, { count, sent }) => (sent ? { ...totals, emailed: totals.emailed + count } : { ...totals, failed: totals.failed + count }),
    { emailed: 0, failed: 0 }
  );
}

// Flag lives on the client itself (not `global`): in production each module instance creates its
// own PrismaClient, and a global flag would leave every client after the first without emails.
if (!prisma.__notificationEmailMiddlewareRegistered) {
  prisma.$use(async (params, next) => {
    const result = await next(params);

    if (params.model === 'Notification' && (params.action === 'create' || params.action === 'createMany')) {
      const notifications = [].concat(params.args.data)
        .filter((data) => !IN_APP_ONLY_NOTIFICATION_TYPES.includes(data.type));

      // Awaited (not fire-and-forget) because on serverless hosts like Vercel the function can be
      // frozen as soon as the response is sent, silently dropping any still-pending email.
      const delivery = notifications.length
        ? await emailNotifications(prisma, notifications).catch((error) => {
            console.error('[email] Notification email dispatch failed:', error);
            return { emailed: 0, failed: notifications.length };
          })
        : { emailed: 0, failed: 0 };

      // Handed back to the caller on the result (non-enumerable, so it never shows up in an API
      // response) — POST /api/reports/text-blast tells the sender whether the emails went out.
      if (result && typeof result === 'object') {
        Object.defineProperty(result, 'emailDelivery', { value: delivery, enumerable: false });
      }
    }

    return result;
  });
  prisma.__notificationEmailMiddlewareRegistered = true;
}

export default prisma;
