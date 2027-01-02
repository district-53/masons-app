import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Navbar from './Navbar.jsx';
import { logout } from '../../service/api.js';

vi.mock('../../service/api.js');

function renderNavbar(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="*" element={<Navbar />} />
        <Route path="/authorization" element={<div>Authorization page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

test('renders navigation links', () => {
  renderNavbar();

  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: 'Cards' })).toHaveAttribute('href', '/cards');
  expect(screen.getByRole('link', { name: 'Duels' })).toHaveAttribute('href', '/duels');
  expect(screen.getByRole('link', { name: 'Map' })).toHaveAttribute('href', '/map');
  expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile');
});

test('logs out and navigates to authorization page', async () => {
  logout.mockResolvedValue({});
  renderNavbar();

  await userEvent.click(screen.getByRole('button', { name: 'Logout' }));

  await waitFor(() => {
    expect(logout).toHaveBeenCalled();
  });
  expect(await screen.findByText('Authorization page')).toBeInTheDocument();
});

test('alerts user when logout fails', async () => {
  logout.mockRejectedValue(new Error('500'));
  const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
  renderNavbar();

  await userEvent.click(screen.getByRole('button', { name: 'Logout' }));

  await waitFor(() => {
    expect(alertSpy).toHaveBeenCalledWith('Could not log out. Refresh the page and try again.');
  });
  alertSpy.mockRestore();
});
