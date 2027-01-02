import { vi } from 'vitest';
import { formatDate } from './formatters.js';

test('returns dash for empty or invalid date', () => {
  expect(formatDate('')).toBe('—');
  expect(formatDate(null)).toBe('—');
  expect(formatDate(undefined)).toBe('—');
  expect(formatDate('not-a-date')).toBe('—');
});

test('formats valid date in uk-UA locale', () => {
  const result = formatDate('2026-12-24T10:00:00Z');
  expect(result).toContain('2026');
  expect(result).toContain('24');
});

test('formats valid date in en-US locale', () => {
  const spy = vi.spyOn(Date.prototype, 'toLocaleDateString').mockImplementation(function (_locale, options) {
    return Intl.DateTimeFormat('en-US', options).format(this);
  });

  const result = formatDate('2026-12-24T10:00:00Z');
  expect(result).toBe('December 24, 2026');

  spy.mockRestore();
});
