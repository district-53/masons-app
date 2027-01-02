import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Registration from './Registration';
import { checkInvite, register } from '../../service/api.js';

const mockNavigate = vi.fn();

vi.mock('../../service/api.js');
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

beforeEach(() => {
  vi.clearAllMocks();
});

function renderRegistration(initialEntry = '/register/abc-token') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/register/:token" element={<Registration />} />
      </Routes>
    </MemoryRouter>,
  );
}

test('loads invite email for a valid token', async () => {
  checkInvite.mockResolvedValue({ email: 'new@mail.com' });

  renderRegistration();

  expect(checkInvite).toHaveBeenCalledWith('abc-token');
  expect(await screen.findByText('Your email: new@mail.com')).toBeInTheDocument();
});

test('shows a message when the invite is not found (404)', async () => {
  const err = new Error('Not found');
  err.status = 404;
  checkInvite.mockRejectedValue(err);

  renderRegistration();

  expect(
    await screen.findByText('This invite is not valid anymore. Ask a member for a new invite.'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Register' })).not.toBeInTheDocument();
});

test('shows the server message when the invite is forbidden (403)', async () => {
  const err = new Error('This invite has already been used.');
  err.status = 403;
  checkInvite.mockRejectedValue(err);

  renderRegistration();

  expect(await screen.findByText('This invite has already been used.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Register' })).not.toBeInTheDocument();
});

test('shows a generic message when checking the invite fails unexpectedly', async () => {
  const err = new Error('Server error');
  err.status = 500;
  checkInvite.mockRejectedValue(err);

  renderRegistration();

  expect(
    await screen.findByText('Something went wrong. Please try again later.'),
  ).toBeInTheDocument();
});

test('shows an error when username or password is empty', async () => {
  checkInvite.mockResolvedValue({ email: 'new@mail.com' });
  renderRegistration();
  await screen.findByText('Your email: new@mail.com');

  fireEvent.click(screen.getByRole('button', { name: 'Register' }));

  expect(screen.getByRole('alert')).toHaveTextContent('Enter a username and a password.');
  expect(register).not.toHaveBeenCalled();
});

test('registers with a trimmed username and navigates to the profile on success', async () => {
  checkInvite.mockResolvedValue({ email: 'new@mail.com' });
  register.mockResolvedValue({});
  renderRegistration();
  await screen.findByText('Your email: new@mail.com');

  fireEvent.change(screen.getByLabelText('username'), { target: { value: '  owl  ' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));

  await waitFor(() => {
    expect(register).toHaveBeenCalledWith('owl', 'secret123');
    expect(mockNavigate).toHaveBeenCalledWith('/profile', { replace: true });
  });
});

test('shows the error message when registration fails', async () => {
  checkInvite.mockResolvedValue({ email: 'new@mail.com' });
  register.mockRejectedValue(new Error('Username is already taken.'));
  renderRegistration();
  await screen.findByText('Your email: new@mail.com');

  fireEvent.change(screen.getByLabelText('username'), { target: { value: 'owl' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Username is already taken.');
  expect(mockNavigate).not.toHaveBeenCalled();
});
