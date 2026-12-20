import getCookie from './cookie.js';

async function fetchFromApi(origin, endpoint, options = {}) {
  const url = `${origin}/${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    let token = getCookie('csrftoken');

    if (!token) {
      const csrfResponse = await fetch(`${origin}/auth/csrf/`, {
        credentials: 'include',
      });

      if (!csrfResponse.ok) {
        throw new Error(`Could not get CSRF token: ${csrfResponse.status}`);
      }

      token = getCookie('csrftoken');
    }

    if (!token) {
      throw new Error('CSRF cookie was not set');
    }

    headers.set('X-CSRFToken', token);
  }

  try {
    const response = await fetch(url, {
      ...options,
      method,
      headers,
      credentials: options.credentials ?? 'include',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching from API:', error);
    throw error;
  }
}

export default fetchFromApi;