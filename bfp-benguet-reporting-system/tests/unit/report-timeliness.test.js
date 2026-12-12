import { describe, expect, it } from 'vitest';
import {
  getIncidentMoment, getSubmissionDeadline, getSubmissionWindowStart, describeLate, getSubmissionTimeliness,
  getFollowUpDelay, isFinallyApprovedReport,
} from '../../lib/report-timeliness';

const HOUR = 3600000;
const DAY = 24 * HOUR;
const incident = { dateOfIncident: '2026-12-01T00:00:00.000Z', timeOfIncident: '14:30' };
const approvedSpot = { reportType: 'SPOT_INVESTIGATION', status: 'APPROVED', passedToId: null, reviewedAt: '2026-12-02T00:00:00.000Z' };
const approvedProgress = { reportType: 'PROGRESS_INVESTIGATION', status: 'APPROVED', passedToId: null, reviewedAt: '2026-12-10T00:00:00.000Z' };

describe('getIncidentMoment', () => {
  it('reads the date and time as Philippine time', () => {
    expect(getIncidentMoment(incident).toISOString()).toBe('2026-12-01T06:30:00.000Z');
  });
  it('defaults to midnight and handles missing dates', () => {
    expect(getIncidentMoment({ dateOfIncident: '2026-12-01' }).toISOString()).toBe('2026-11-30T16:00:00.000Z');
    expect(getIncidentMoment({})).toBeNull();
    expect(getIncidentMoment({ dateOfIncident: 'not a date' })).toBeNull();
  });
});

describe('getSubmissionDeadline', () => {
  it('gives the Spot report 24 hours from the fire', () => {
    expect(getSubmissionDeadline('SPOT_INVESTIGATION', { incident }).toISOString()).toBe('2026-12-02T06:30:00.000Z');
    expect(getSubmissionDeadline('SPOT_INVESTIGATION', {})).toBeNull();
  });
  it('counts Progress from the approved Spot report', () => {
    expect(getSubmissionDeadline('PROGRESS_INVESTIGATION', { caseReports: [approvedSpot] }).toISOString()).toBe('2026-12-17T00:00:00.000Z');
    expect(getSubmissionDeadline('PROGRESS_INVESTIGATION', { caseReports: [{ ...approvedSpot, passedToId: 7 }] })).toBeNull();
  });
  it('counts Final from Progress, or from Spot when Progress was skipped', () => {
    expect(getSubmissionDeadline('FINAL_INVESTIGATION', { caseReports: [approvedSpot, approvedProgress] }).toISOString()).toBe('2027-01-24T00:00:00.000Z');
    expect(getSubmissionDeadline('FINAL_INVESTIGATION', { caseReports: [approvedSpot] }).toISOString()).toBe('2027-01-16T00:00:00.000Z');
  });
  it('has no deadline for other report types', () => {
    expect(getSubmissionDeadline('MDFIR', {})).toBeNull();
    expect(getSubmissionDeadline('PROGRESS_INVESTIGATION')).toBeNull();
  });
});

describe('getSubmissionWindowStart', () => {
  it('opens Progress after 7 days and Final after 30 days', () => {
    expect(getSubmissionWindowStart('PROGRESS_INVESTIGATION', { caseReports: [approvedSpot] }).toISOString()).toBe('2026-12-09T00:00:00.000Z');
    expect(getSubmissionWindowStart('FINAL_INVESTIGATION', { caseReports: [approvedSpot] }).toISOString()).toBe('2027-01-01T00:00:00.000Z');
    expect(getSubmissionWindowStart('SPOT_INVESTIGATION', { caseReports: [] })).toBeNull();
  });
});

describe('describeLate', () => {
  it('uses days, or hours under a day', () => {
    expect(describeLate(3 * DAY)).toBe('3 days');
    expect(describeLate(DAY)).toBe('1 day');
    expect(describeLate(5 * HOUR)).toBe('5 hours');
    expect(describeLate(1000)).toBe('1 hour');
  });
});

describe('getSubmissionTimeliness', () => {
  it('is null for drafts or without a deadline', () => {
    expect(getSubmissionTimeliness(null)).toBeNull();
    expect(getSubmissionTimeliness({ status: 'DRAFT' })).toBeNull();
    expect(getSubmissionTimeliness({ status: 'SUBMITTED', reportType: 'MDFIR', submittedAt: '2026-12-01' })).toBeNull();
  });
  it('marks an on-time Spot report', () => {
    const report = { status: 'SUBMITTED', reportType: 'SPOT_INVESTIGATION', submittedAt: '2026-12-01T10:00:00Z', incident };
    expect(getSubmissionTimeliness(report).status).toBe('ON_TIME');
  });
  it('marks a delayed Spot report with how late it was', () => {
    const report = { status: 'SUBMITTED', reportType: 'SPOT_INVESTIGATION', submittedAt: '2026-12-05T06:30:00Z' };
    const result = getSubmissionTimeliness(report, { incident });
    expect(result).toMatchObject({ status: 'DELAYED', late: '3 days', daysLate: 3 });
    expect(result.detail).toContain('after the deadline');
  });
});

describe('getFollowUpDelay', () => {
  it('only tracks finally approved Spot/Progress reports', () => {
    expect(isFinallyApprovedReport({ status: 'APPROVED', passedToId: 3 })).toBe(false);
    expect(getFollowUpDelay({ ...approvedSpot, status: 'SUBMITTED' })).toBeNull();
    expect(getFollowUpDelay({ reportType: 'FINAL_INVESTIGATION', status: 'APPROVED', passedToId: null })).toBeNull();
  });
  it('reports the next report once it is submitted', () => {
    const progress = { reportType: 'PROGRESS_INVESTIGATION', status: 'SUBMITTED' };
    const final = { reportType: 'FINAL_INVESTIGATION', status: 'SUBMITTED' };
    expect(getFollowUpDelay(approvedSpot, [progress]).label).toBe('Progress report submitted');
    expect(getFollowUpDelay(approvedSpot, [final]).label).toBe('Final report submitted');
    expect(getFollowUpDelay(approvedProgress, [approvedSpot, final]).level).toBe('submitted');
  });
  it('is waiting before the period opens, due inside it and delayed after it', () => {
    expect(getFollowUpDelay(approvedSpot, [], new Date('2026-12-05T00:00:00Z')).level).toBe('waiting');
    expect(getFollowUpDelay(approvedSpot, [], new Date('2026-12-12T00:00:00Z'))).toMatchObject({ level: 'due', label: 'Progress report due in 5 days' });
    expect(getFollowUpDelay(approvedSpot, [], new Date('2026-12-20T00:00:00Z'))).toMatchObject({ level: 'delayed', daysLate: 3 });
    expect(getFollowUpDelay(approvedProgress, [approvedSpot], new Date('2027-01-10T00:00:00Z')).label).toBe('Final report due in 14 days');
  });
  it('is null when the anchor report has no review date', () => {
    expect(getFollowUpDelay({ ...approvedSpot, reviewedAt: null }, [], new Date())).toBeNull();
  });
});
