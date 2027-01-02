import { vi } from 'vitest';
import fetchFromApi from './fetch.js';

const origin = 'http://localhost:8000/api';

beforeEach(() => {
  vi.clearAllMocks();
  document.cookie = 'csrftoken=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  global.fetch = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

test('performs GET request and returns parsed JSON', async () => {
  global.fetch.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ ok: true }),
  });

  const data = await fetchFromApi(origin, 'items/');

  expect(data).toEqual({ ok: true });
  expect(global.fetch).toHaveBeenCalledWith(
    `${origin}/items/`,
    expect.objectContaining({
      method: 'GET',
      credentials: 'include',
    })
  );
});

test('returns null for 204 No Content response', async () => {
  global.fetch.mockResolvedValue({
    ok: true,
    status: 204,
  });

  const data = await fetchFromApi(origin, 'items/');
  expect(data).toBeNull();
});

test('fetches CSRF token when missing for POST request and sets header', async () => {
  global.fetch
    .mockImplementationOnce(async () => {
      document.cookie = 'csrftoken=fresh-token; path=/';
      return { ok: true, status: 200 };
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ created: true }),
    });

  const data = await fetchFromApi(origin, 'items/', { method: 'POST' });

  expect(data).toEqual({ created: true });
  expect(global.fetch).toHaveBeenNthCalledWith(1, `${origin}/auth/csrf/`, {
    credentials: 'include',
  });
  const headers = global.fetch.mock.calls[1][1].headers;
  expect(headers.get('X-CSRFToken')).toBe('fresh-token');
});

test('throws when CSRF endpoint fails', async () => {
  global.fetch.mockResolvedValueOnce({ ok: false, status: 500 });

  await expect(fetchFromApi(origin, 'items/', { method: 'POST' })).rejects.toThrow(
    'Could not get CSRF token: 500'
  );
});

test('throws when CSRF cookie is still missing after fetch', async () => {
  global.fetch.mockResolvedValueOnce({ ok: true, status: 200 });

  await expect(fetchFromApi(origin, 'items/', { method: 'DELETE' })).rejects.toThrow(
    'CSRF cookie was not set'
  );
});

test('throws error with detail message and status on non-ok response', async () => {
  global.fetch.mockResolvedValue({
    ok: false,
    status: 400,
    json: async () => ({ detail: 'Invalid input' }),
  });

  await expect(fetchFromApi(origin, 'items/')).rejects.toMatchObject({
    message: 'Invalid input',
    status: 400,
  });
});

test('falls back to HTTP status message when response body is empty', async () => {
  global.fetch.mockResolvedValue({
    ok: false,
    status: 500,
    json: async () => {
      throw new Error('no json');
    },
  });

  await expect(fetchFromApi(origin, 'items/')).rejects.toMatchObject({
    message: 'HTTP error! status: 500',
    status: 500,
  });
});
