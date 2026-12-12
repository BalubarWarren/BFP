import { NextResponse } from 'next/server';

// Shared request-input checks, so bad input gets a 400 with a clear message instead of reaching
// the database (or a catch-all that answers 500).

const badRequest = (error) => NextResponse.json({ error }, { status: 400 });

// Route ids ([id] segments) must be whole numbers. Negative ids are the demo reports
// (lib/demo-reports.js). Returns the number, or null for anything else ("abc", "1.5", "1e3").
export function parseIdParam(value) {
  if (typeof value !== 'string' || !/^-?\d{1,10}$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && Math.abs(id) <= 2147483647 ? id : null;
}

export const invalidIdResponse = () => badRequest('Invalid id');

// Reads a JSON body. Returns { body } on success or { response } (a 400) when it isn't valid JSON.
export async function readJsonBody(request) {
  try {
    return { body: await request.json() };
  } catch {
    return { response: badRequest('Request body must be valid JSON') };
  }
}

// Free text typed into reports. A field this long is not a real report, and the limit keeps a
// single request from filling the database.
export const MAX_TEXT_LENGTH = 20000;

// Markup and script: report text is plain text, so any HTML tag, script URL or inline event
// handler is refused rather than stored.
const TAG_START = /<\s*(?:\/\s*)?[a-z!?]/i;
const htmlTag = {
  test(value) {
    const start = TAG_START.exec(value);
    return start !== null && value.includes('>', start.index + start[0].length);
  },
};
const MARKUP_PATTERNS = [htmlTag, /<\s*script/i, /javascript\s*:/i,
  /\bon(error|load|click|dblclick|mouse\w+|pointer\w+|focus\w*|blur|key\w+|submit|change|input|toggle|animation\w+|begin|end)\s*=/i];

// The common SQL-injection signatures. Queries are parameterised (Prisma), so these could not run
// anyway; they are refused so attack strings are never stored in official records. Kept to
// unambiguous forms so ordinary report wording never matches.
const SQL_PATTERNS = [
  /;\s*(drop|delete|truncate|alter|insert|update|create|grant|exec)\b/i,
  /\bunion\s+(all\s+)?select\b/i,
  /['"]\s*(or|and)\s+['"]?\w*['"]?\s*=/i,
  /['"]\s*;\s*--/,
  /\/\*.*\*\//,
  /\b(sleep|pg_sleep|benchmark)\s*\(/i,
  /\bxp_cmdshell\b/i,
];

// Checks one text value. Returns an error message, or null when it is acceptable.
export function checkText(value, label = 'Text') {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return `${label} must be text`;
  if (value.length > MAX_TEXT_LENGTH) return `${label} is too long (maximum ${MAX_TEXT_LENGTH.toLocaleString('en-US')} characters)`;
  if (MARKUP_PATTERNS.some((pattern) => pattern.test(value))) return `${label} cannot contain HTML or script`;
  if (SQL_PATTERNS.some((pattern) => pattern.test(value))) return `${label} contains characters that are not allowed`;
  return null;
}

// Checks every string inside a report's content object (nested objects and arrays included).
export function checkReportContent(content, path = 'Report content') {
  if (typeof content === 'string') return checkText(content, path);
  if (Array.isArray(content)) {
    for (const item of content) {
      const error = checkReportContent(item, path);
      if (error) return error;
    }
    return null;
  }
  if (content && typeof content === 'object') {
    for (const [key, value] of Object.entries(content)) {
      const error = checkReportContent(value, `Field "${key}"`);
      if (error) return error;
    }
  }
  return null;
}

// The free-text fields stored on the report row itself (outside its content JSON).
export function checkReportFields(fields) {
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === '') continue;
    if (typeof value === 'number' || typeof value === 'boolean') continue;
    const error = checkText(value, `Field "${key}"`);
    if (error) return error;
  }
  return null;
}
