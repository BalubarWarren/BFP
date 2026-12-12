import { describe, expect, it, vi } from 'vitest';
import { cn, formatDate, formatDateTime, getStatusColor, isAuthError, parseJsonField } from '../../lib/utils';
import { getBarangays, matchBarangay } from '../../lib/barangays';
import { focusOnMount } from '../../lib/focus';

describe('utils', () => {
  it('joins class names, skipping empty ones', () => {
    expect(cn('a', false, null, 'b', '')).toBe('a b');
  });
  it('parses JSON fields safely', () => {
    expect(parseJsonField('[1,2]')).toEqual([1, 2]);
    expect(parseJsonField('{bad')).toEqual([]);
    expect(parseJsonField(null, {})).toEqual({});
    const value = [{ a: 1 }];
    expect(parseJsonField(value)).toBe(value);
  });
  it('treats only 401 as an ended session', () => {
    expect(isAuthError({ response: { status: 401 } })).toBe(true);
    expect(isAuthError({ response: { status: 403 } })).toBe(false);
    expect(isAuthError(undefined)).toBe(false);
  });
  it('colors known statuses and falls back for unknown ones', () => {
    expect(getStatusColor('APPROVED')).toContain('green');
    expect(getStatusColor('SOMETHING')).toContain('gray');
  });
  it('formats dates', () => {
    expect(formatDate('2026-12-12T04:00:00Z')).toContain('2026');
    expect(formatDateTime('2026-12-12T04:00:00Z')).toContain('2026');
  });
});

describe('barangays', () => {
  it('lists a municipality’s barangays, ignoring case and spacing', () => {
    expect(getBarangays('la trinidad')).toContain('Pico');
    expect(getBarangays('Nowhere')).toEqual([]);
    expect(getBarangays('')).toEqual([]);
  });
  it('matches stored values to the listed barangay', () => {
    expect(matchBarangay('Bakun', 'Brgy. Poblacion')).toBe('Poblacion (Central)');
    expect(matchBarangay('Bakun', 'poblacion central')).toBe('Poblacion (Central)');
    expect(matchBarangay('Tublay', 'Barangay Caponga')).toBe('Caponga (Poblacion)');
    expect(matchBarangay('Atok', 'Somewhere')).toBeNull();
    expect(matchBarangay('Atok', '   ')).toBeNull();
  });
});

describe('focusOnMount', () => {
  it('focuses the element and ignores null refs', () => {
    const element = { focus: vi.fn() };
    focusOnMount(element);
    expect(element.focus).toHaveBeenCalledOnce();
    expect(() => focusOnMount(null)).not.toThrow();
  });
});
