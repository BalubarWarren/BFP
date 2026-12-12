import { describe, expect, it } from 'vitest';
import { checkText, checkReportContent, checkReportFields, parseIdParam, readJsonBody, MAX_TEXT_LENGTH } from '../../lib/validation';

describe('parseIdParam', () => {
  it.each([['12', 12], ['-3', -3], ['abc', null], ['1.5', null], ['1e3', null], ['99999999999', null], [5, null]])('%s -> %s', (value, expected) => {
    expect(parseIdParam(value)).toBe(expected);
  });
});

describe('checkText', () => {
  it.each([
    'The fire started in the kitchen at 2:30 pm.',
    'Damage < 5,000 pesos and the area > 20 sq m',
    "Owner's house; the neighbour's car was moved",
    'Units: E-1 and E-2 responded = 2 trucks',
  ])('accepts ordinary report wording: %s', (text) => {
    expect(checkText(text)).toBeNull();
  });
  it.each([
    '<b>bold</b>',
    '< script >alert(1)',
    'click javascript:alert(1)',
    'img onerror=alert(1)',
    '</div>',
  ])('refuses markup: %s', (text) => {
    expect(checkText(text, 'Narrative')).toBe('Narrative cannot contain HTML or script');
  });
  it.each([
    "x'; DROP TABLE users",
    '1 UNION SELECT password FROM users',
    "' OR '1'='1",
    "admin' ; --",
    'a /* comment */ b',
    'pg_sleep(10)',
    'xp_cmdshell',
  ])('refuses SQL injection strings: %s', (text) => {
    expect(checkText(text)).toBe('Text contains characters that are not allowed');
  });
  it('refuses text over the length limit and skips empty values', () => {
    expect(checkText('a'.repeat(MAX_TEXT_LENGTH + 1))).toMatch(/too long/);
    expect(checkText('')).toBeNull();
    expect(checkText(null)).toBeNull();
  });
});

describe('checkReportContent / checkReportFields', () => {
  it('checks nested strings and names the field', () => {
    expect(checkReportContent({ narrative: 'ok', items: ['fine', { note: '<i>x</i>' }] })).toBe('Field "note" cannot contain HTML or script');
    expect(checkReportContent({ a: 1, b: [true, null], c: 'fine' })).toBeNull();
    expect(checkReportContent('a < b')).toBeNull();
    expect(checkReportContent('<p>x</p>')).toBe('Report content cannot contain HTML or script');
  });
  it('skips numbers, booleans and empty fields', () => {
    expect(checkReportFields({ a: 1, b: false, c: '', d: null, e: 'Engine 1' })).toBeNull();
    expect(checkReportFields({ respondingOfficer: '<script>' })).toBe('Field "respondingOfficer" cannot contain HTML or script');
  });
});

describe('readJsonBody', () => {
  it('returns the body, or a 400 for invalid JSON', async () => {
    expect(await readJsonBody(new Request('http://x', { method: 'POST', body: '{"a":1}' }))).toEqual({ body: { a: 1 } });
    const { response } = await readJsonBody(new Request('http://x', { method: 'POST', body: '{bad' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Request body must be valid JSON' });
  });
});
