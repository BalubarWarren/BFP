import { describe, expect, it, vi } from 'vitest';

// The database is not used by the checks tested here.
vi.mock('../../lib/prisma', () => ({ default: {} }));

const {
  SubmissionError, isFollowUpReport, parseJsonField, toCasualtyCount, collectUploads, parseUploadedAttachments,
  validateReportInput, checkHasMainAttachment, checkOwnMunicipality,
} = await import('../../lib/report-submission');
const { applyListFilters } = await import('../../lib/report-list');

const STORAGE = 'https://example.supabase.co/storage/v1/object/public/report-attachments/';
const validBody = { reportType: 'SPOT_INVESTIGATION', municipalityId: '3', reportDate: '2026-12-01' };

const expectRefusal = (fn, message, status = 400) => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(SubmissionError);
    expect(error.message).toBe(message);
    expect(error.status).toBe(status);
    return;
  }
  throw new Error('expected a SubmissionError');
};

describe('small helpers', () => {
  it('knows the follow-up report types', () => {
    expect(isFollowUpReport('PROGRESS_INVESTIGATION')).toBe(true);
    expect(isFollowUpReport('SPOT_INVESTIGATION')).toBe(false);
  });
  it('parses JSON fields with an object fallback', () => {
    expect(parseJsonField('{"a":1}')).toEqual({ a: 1 });
    expect(parseJsonField('nope')).toEqual({});
    expect(parseJsonField(undefined)).toEqual({});
  });
  it.each([['5', 5], [0, 0], ['', null], [null, null], ['-1', null], ['2.5', null], ['10000', null]])('casualty count %s -> %s', (value, expected) => {
    expect(toCasualtyCount(value)).toBe(expected);
  });
  it('keeps the status and extra fields on a SubmissionError', () => {
    const error = new SubmissionError('Late', 422, { requiresExplanation: true });
    expect([error.message, error.status, error.extra]).toEqual(['Late', 422, { requiresExplanation: true }]);
  });
});

describe('collectUploads', () => {
  it('returns empty lists without form data', () => {
    expect(collectUploads(null).main).toEqual([]);
  });
  it('groups the real files by field and drops empty ones', () => {
    const form = new FormData();
    form.append('attachments', new File(['pdf'], 'report.pdf', { type: 'application/pdf' }));
    form.append('attachments', new File([], 'empty.pdf'));
    form.append('emsAttachments', new File(['ems'], 'ems.pdf'));
    form.append('supportingAttachments', new File(['lab'], 'lab.pdf'));
    form.append('supportingDocTypes', 'LAB_RESULT');
    const uploads = collectUploads(form);
    expect(uploads.main.map((f) => f.name)).toEqual(['report.pdf']);
    expect(uploads.ems).toHaveLength(1);
    expect(uploads.supportingDocTypes).toEqual(['LAB_RESULT']);
    expect(uploads.explanation).toEqual([]);
  });
});

describe('parseUploadedAttachments', () => {
  it('accepts files in our own storage bucket', () => {
    const [attachment] = parseUploadedAttachments(JSON.stringify([{ name: 'a.pdf', type: 'application/pdf', size: '12', url: `${STORAGE}a.pdf`, kind: 'EMS' }]));
    expect(attachment).toEqual({ name: 'a.pdf', type: 'application/pdf', size: 12, url: `${STORAGE}a.pdf`, kind: 'EMS' });
  });
  it.each([
    [[{ url: 'javascript:alert(1)' }]],
    [[{ url: `${STORAGE}../secret` }]],
    [{ url: `${STORAGE}a.pdf` }],
    [Array.from({ length: 21 }, () => ({ url: `${STORAGE}a.pdf` }))],
  ])('refuses %#', (value) => {
    expectRefusal(() => parseUploadedAttachments(value), 'Invalid attachment');
  });
});

describe('validateReportInput', () => {
  it('accepts a complete report', () => {
    expect(() => validateReportInput(validBody, { narrative: 'Fire in a kitchen', casualtiesInjured: '2' })).not.toThrow();
  });
  it.each([
    [{ ...validBody, reportDate: '' }, {}, 'Missing required fields'],
    [{ ...validBody, reportType: 'OTHER' }, {}, 'Invalid report type'],
    [validBody, { narrative: '<script>x</script>' }, 'Field "narrative" cannot contain HTML or script'],
    [{ ...validBody, respondingOfficer: "' OR '1'='1" }, {}, 'Field "respondingOfficer" contains characters that are not allowed'],
    [validBody, { casualtiesFatalities: '1.5' }, 'Casualty counts must be whole numbers'],
    [{ ...validBody, municipalityId: 'abc' }, {}, 'Invalid municipality or report date'],
    [{ ...validBody, reportDate: 'someday' }, {}, 'Invalid municipality or report date'],
  ])('refuses invalid input %#', (body, content, message) => {
    expectRefusal(() => validateReportInput(body, content), message);
  });
});

describe('attachment and municipality checks', () => {
  it('requires the investigation report itself', () => {
    expect(() => checkHasMainAttachment([{ url: 'x' }], [])).not.toThrow();
    expect(() => checkHasMainAttachment([], [{ name: 'upload.pdf' }])).not.toThrow();
    expectRefusal(() => checkHasMainAttachment([{ kind: 'EMS' }], []), 'At least one attachment is required.');
  });
  it('keeps municipal roles to their own municipality', () => {
    expect(() => checkOwnMunicipality({ role: 'INVESTIGATOR', municipalityId: 3 }, 3)).not.toThrow();
    expectRefusal(() => checkOwnMunicipality({ role: 'INVESTIGATOR', municipalityId: 3 }, 4), 'Forbidden', 403);
    expect(() => checkOwnMunicipality({ role: 'PROVINCIAL_CHIEF_IIS', municipalityId: null }, 4)).not.toThrow();
  });
});

describe('applyListFilters', () => {
  const where = { status: 'APPROVED' };
  it('adds the optional filters without changing the original', () => {
    const result = applyListFilters({}, { role: 'ADMIN' }, { reportType: 'MDFIR', status: 'SUBMITTED', municipalityId: '4' });
    expect(result).toEqual({ reportType: 'MDFIR', status: 'SUBMITTED', municipalityId: 4 });
  });
  it('never lets a status filter widen the approved archive', () => {
    expect(applyListFilters(where, { role: 'ADMIN' }, { status: 'SUBMITTED', view: 'approved' })).toEqual(where);
  });
  it('ignores the municipality filter for municipal roles', () => {
    expect(applyListFilters({}, { role: 'INVESTIGATOR' }, { municipalityId: '4' })).toEqual({});
  });
});
