import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import App from './App';
import { getMe, getTradeRequests, getVoting } from './service/api.js';

vi.mock('./service/api.js');

beforeEach(() => {
  vi.clearAllMocks();
  window.history.pushState({}, '', '/');
  getTradeRequests.mockResolvedValue([]);
  getVoting.mockRejectedValue({ status: 404 });
});

test('renders navbar with Home and Profile links when authenticated', async () => {
  getMe.mockResolvedValue({ id: 1, username: 'owl' });

  render(<App />);

  expect(await screen.findByText('MASONS')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^home$/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /profile/i })).toBeInTheDocument();
  expect(getMe).toHaveBeenCalledTimes(1);
});

test('redirects to /authorization when getMe fails', async () => {
  getMe.mockRejectedValue(new Error('Unauthorized'));

  render(<App />);

  await waitFor(() => {
    expect(window.location.pathname).toBe('/authorization');
  });
  expect(await screen.findByRole('button', { name: 'Authorize' })).toBeInTheDocument();
  expect(screen.queryByText('MASONS')).not.toBeInTheDocument();
});

test('renders authorization page without calling getMe', () => {
  window.history.pushState({}, '', '/authorization');

  render(<App />);

  expect(screen.getByRole('button', { name: 'Authorize' })).toBeInTheDocument();
  expect(getMe).not.toHaveBeenCalled();
});

test('renders not found page for unknown routes', () => {
  window.history.pushState({}, '', '/does-not-exist');

  render(<App />);

  expect(screen.getByText('404 — Page Not Found')).toBeInTheDocument();
  expect(screen.queryByText('MASONS')).not.toBeInTheDocument();
  expect(getMe).not.toHaveBeenCalled();
});
