import getCookie from './cookie.js';

afterEach(() => {
  document.cookie = 'csrftoken=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  document.cookie = 'other=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

test('returns cookie value by name', () => {
  document.cookie = 'csrftoken=abc123; path=/';
  document.cookie = 'other=hello%20world; path=/';

  expect(getCookie('csrftoken')).toBe('abc123');
  expect(getCookie('other')).toBe('hello world');
});

test('returns null when cookie does not exist', () => {
  expect(getCookie('missing')).toBeNull();
});
