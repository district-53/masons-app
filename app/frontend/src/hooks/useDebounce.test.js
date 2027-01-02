import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { useDebounce } from './useDebounce.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test('returns initial value immediately', () => {
  const { result } = renderHook(() => useDebounce('hello', 300));
  expect(result.current).toBe('hello');
});

test('updates value after delay', () => {
  const { result, rerender } = renderHook(
    ({ value, delay }) => useDebounce(value, delay),
    { initialProps: { value: 'a', delay: 300 } }
  );

  rerender({ value: 'ab', delay: 300 });
  expect(result.current).toBe('a');

  act(() => {
    vi.advanceTimersByTime(299);
  });
  expect(result.current).toBe('a');

  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(result.current).toBe('ab');
});

test('resets timer when value changes before delay expires', () => {
  const { result, rerender } = renderHook(
    ({ value, delay }) => useDebounce(value, delay),
    { initialProps: { value: 'a', delay: 300 } }
  );

  rerender({ value: 'ab', delay: 300 });
  act(() => {
    vi.advanceTimersByTime(200);
  });

  rerender({ value: 'abc', delay: 300 });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current).toBe('a');

  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(result.current).toBe('abc');
});
