import { describe, expect, it } from 'vitest';
import { EMPTY_REPORT_FILTERS, extractQrToken, hasActiveFilters, matchesReportFilters } from '../../lib/report-search';

const report = {
  id: 42,
  qrToken: 'AbC123',
  status: 'SUBMITTED',
  reportType: 'SPOT_INVESTIGATION',
  category: 'RESIDENTIAL',
  municipality: { name: 'La Trinidad' },
  submittedBy: { name: 'Juan Dela Cruz' },
  incident: { referenceNumber: 'BEN-2026-0007', dateOfIncident: '2026-12-01T00:00:00Z', barangay: 'Pico', address: 'Km 5' },
};

describe('extractQrToken', () => {
  it('reads the token from a verify link or takes the bare token', () => {
    expect(extractQrToken('https://firetrack.example/verify/AbC123?x=1')).toBe('AbC123');
    expect(extractQrToken('  AbC123  ')).toBe('AbC123');
    expect(extractQrToken(null)).toBe('');
  });
});

describe('hasActiveFilters', () => {
  it('is true only when a filter has a value', () => {
    expect(hasActiveFilters(EMPTY_REPORT_FILTERS)).toBe(false);
    expect(hasActiveFilters(undefined)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_REPORT_FILTERS, status: 'APPROVED' })).toBe(true);
  });
});

describe('matchesReportFilters', () => {
  const match = (filters) => matchesReportFilters(report, { ...EMPTY_REPORT_FILTERS, ...filters });

  it('matches everything without filters', () => {
    expect(matchesReportFilters(report, null)).toBe(true);
    expect(match({})).toBe(true);
  });
  it.each(['ben-2026', '#42', 'trinidad', 'juan', 'spot investigation', 'https://x/verify/abc123'])('finds the report by "%s"', (query) => {
    expect(match({ query })).toBe(true);
  });
  it('rejects a query that matches nothing', () => {
    expect(match({ query: 'baguio' })).toBe(false);
  });
  it('filters by the incident day in Philippine time', () => {
    expect(match({ incidentDate: '2026-12-01' })).toBe(true);
    expect(match({ incidentDate: '2026-12-02' })).toBe(false);
    expect(matchesReportFilters({ reportDate: '2026-12-03T02:00:00Z' }, { incidentDate: '2026-12-03' })).toBe(true);
  });
  it('filters by location, classification and status', () => {
    expect(match({ location: 'pico' })).toBe(true);
    expect(match({ location: 'km 5' })).toBe(true);
    expect(match({ location: 'Itogon' })).toBe(false);
    expect(match({ classification: 'RESIDENTIAL' })).toBe(true);
    expect(match({ classification: 'TRANSPORT' })).toBe(false);
    expect(match({ status: 'APPROVED' })).toBe(false);
  });
});
