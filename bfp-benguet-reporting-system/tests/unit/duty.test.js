import { describe, expect, it } from 'vitest';
import {
  DUTY, addDays, isDateString, parseWeekdays, isScheduledOn, dutyStatusOn, dutyCalendar, nextDutyDate,
  describeSchedule, parseDutyOverride, parseDutySchedule,
} from '../../lib/duty';

const weekly = { pattern: 'WEEKLY', weekdays: '1,3,5' }; // Mon, Wed, Fri
const rotation = { pattern: 'ROTATION', rotationStart: '2026-12-01', rotationCycle: 3, rotationOnDays: 1 };

describe('dates', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('accepts only real YYYY-MM-DD dates', () => {
    expect(isDateString('2026-12-12')).toBe(true);
    expect(isDateString('2026-13-01')).toBe(false);
    expect(isDateString('12/12/2026')).toBe(false);
    expect(isDateString(null)).toBe(false);
  });
  it('parses weekday lists, dropping invalid days', () => {
    expect(parseWeekdays('0,6,7,')).toEqual([0, 6]);
    expect(parseWeekdays('')).toEqual([]);
  });
});

describe('isScheduledOn', () => {
  it('follows a weekly schedule', () => {
    expect(isScheduledOn(weekly, '2026-12-14')).toBe(true); // Monday
    expect(isScheduledOn(weekly, '2026-12-15')).toBe(false); // Tuesday
  });
  it('follows a rotation, before and after its start date', () => {
    expect(isScheduledOn(rotation, '2026-12-01')).toBe(true);
    expect(isScheduledOn(rotation, '2026-12-02')).toBe(false);
    expect(isScheduledOn(rotation, '2026-12-04')).toBe(true);
    expect(isScheduledOn(rotation, '2026-11-28')).toBe(true);
  });
  it('returns null when there is no usable schedule', () => {
    expect(isScheduledOn(null, '2026-12-14')).toBeNull();
    expect(isScheduledOn({ pattern: 'WEEKLY', weekdays: '' }, '2026-12-14')).toBeNull();
    expect(isScheduledOn({ ...rotation, rotationCycle: 1 }, '2026-12-14')).toBeNull();
    expect(isScheduledOn({ pattern: 'OTHER' }, '2026-12-14')).toBeNull();
  });
});

describe('dutyStatusOn', () => {
  it('lets an active personal exception win over the schedule', () => {
    const person = { dutyOverride: 'ON_LEAVE', dutyOverrideUntil: '2026-12-20', dutyOverrideNote: 'Family' };
    expect(dutyStatusOn(person, weekly, '2026-12-14')).toEqual({ status: 'ON_LEAVE', source: 'self', until: '2026-12-20', note: 'Family' });
  });
  it('ignores an exception that has ended', () => {
    const person = { dutyOverride: 'ON_LEAVE', dutyOverrideUntil: '2026-12-10' };
    expect(dutyStatusOn(person, weekly, '2026-12-14').status).toBe(DUTY.ON_DUTY);
    expect(dutyStatusOn(person, weekly, '2026-12-15').status).toBe(DUTY.OFF_DUTY);
  });
  it('reports NO_SCHEDULE when nothing is known', () => {
    expect(dutyStatusOn({}, null, '2026-12-14')).toEqual({ status: DUTY.NO_SCHEDULE, source: null, until: null, note: null });
  });
});

describe('calendar', () => {
  it('lists the next days and finds the next duty day', () => {
    const days = dutyCalendar({}, weekly, 3, '2026-12-14');
    expect(days.map((d) => d.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(nextDutyDate({}, weekly, '2026-12-14')).toBe('2026-12-16');
    expect(nextDutyDate({}, null, '2026-12-14')).toBeNull();
  });
});

describe('describeSchedule', () => {
  it('describes each kind of schedule', () => {
    expect(describeSchedule(null)).toBe('No schedule set');
    expect(describeSchedule({ pattern: 'WEEKLY', weekdays: '5,1' })).toBe('Mon, Fri');
    expect(describeSchedule({ pattern: 'WEEKLY', weekdays: '' })).toBe('No schedule set');
    expect(describeSchedule(rotation)).toBe('24 hours on, 48 hours off');
    expect(describeSchedule({ pattern: 'ROTATION', rotationCycle: 5, rotationOnDays: 2 })).toBe('2 on, 3 off (days)');
  });
});

describe('parseDutyOverride', () => {
  const today = '2026-12-12';
  it('clears the exception when no status is given', () => {
    expect(parseDutyOverride({}, today).data.dutyOverride).toBeNull();
  });
  it('accepts a valid exception and trims the note', () => {
    const { data } = parseDutyOverride({ status: 'UNAVAILABLE', until: '2026-12-20', note: '  sick  ' }, today);
    expect(data).toMatchObject({ dutyOverride: 'UNAVAILABLE', dutyOverrideUntil: '2026-12-20', dutyOverrideNote: 'sick' });
  });
  it('defaults the end date to today', () => {
    expect(parseDutyOverride({ status: 'ON_DUTY' }, today).data.dutyOverrideUntil).toBe(today);
  });
  it.each([
    [{ status: 'OFF_DUTY' }, 'Invalid duty status'],
    [{ status: 'ON_LEAVE', until: 'soon' }, 'Invalid end date'],
    [{ status: 'ON_LEAVE', until: '2026-12-01' }, 'The end date cannot be in the past'],
    [{ status: 'ON_LEAVE', until: '2027-06-01' }, 'The end date can be at most 90 days away'],
  ])('refuses %o', (body, error) => {
    expect(parseDutyOverride(body, today)).toEqual({ error });
  });
});

describe('parseDutySchedule', () => {
  it('removes the schedule for NONE or no pattern', () => {
    expect(parseDutySchedule({ pattern: 'NONE' })).toEqual({ data: null });
    expect(parseDutySchedule(undefined)).toEqual({ data: null });
  });
  it('normalizes weekly days', () => {
    expect(parseDutySchedule({ pattern: 'WEEKLY', weekdays: [5, '1', 1, 9] }).data.weekdays).toBe('1,5');
    expect(parseDutySchedule({ pattern: 'WEEKLY', weekdays: [] })).toEqual({ error: 'Pick at least one duty day' });
  });
  it('validates rotations', () => {
    expect(parseDutySchedule({ pattern: 'ROTATION', rotationStart: '2026-12-01', rotationCycle: '3', rotationOnDays: '1' }).data)
      .toMatchObject({ rotationCycle: 3, rotationOnDays: 1 });
    expect(parseDutySchedule({ pattern: 'ROTATION', rotationStart: 'x', rotationCycle: 3, rotationOnDays: 1 }).error).toMatch(/date/);
    expect(parseDutySchedule({ pattern: 'ROTATION', rotationStart: '2026-12-01', rotationCycle: 20, rotationOnDays: 1 }).error).toMatch(/2 to 14/);
    expect(parseDutySchedule({ pattern: 'ROTATION', rotationStart: '2026-12-01', rotationCycle: 3, rotationOnDays: 3 }).error).toMatch(/fewer than/);
  });
  it('refuses unknown patterns', () => {
    expect(parseDutySchedule({ pattern: 'MONTHLY' })).toEqual({ error: 'Invalid schedule type' });
  });
});
