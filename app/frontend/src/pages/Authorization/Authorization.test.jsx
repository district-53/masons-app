import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Authorization from './Authorization';
import { login } from '../../service/api.js';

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

function renderAuthorization() {
  return render(
    <MemoryRouter>
      <Authorization />
    </MemoryRouter>,
  );
}

test('shows an error when email or password is empty', () => {
  renderAuthorization();

  fireEvent.click(screen.getByRole('button', { name: 'Authorize' }));

  expect(screen.getByRole('alert')).toHaveTextContent('Access not confirmed. Attempt logged.');
  expect(login).not.toHaveBeenCalled();
});

test('shows an error when fields contain only spaces', () => {
  renderAuthorization();

  fireEvent.change(screen.getByLabelText('email'), { target: { value: '   ' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Authorize' }));

  expect(screen.getByRole('alert')).toHaveTextContent('Access not confirmed. Attempt logged.');
  expect(login).not.toHaveBeenCalled();
});

test('logs in and navigates to the profile on success', async () => {
  login.mockResolvedValue({});
  renderAuthorization();

  fireEvent.change(screen.getByLabelText('email'), { target: { value: 'user@mail.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Authorize' }));

  await waitFor(() => {
    expect(login).toHaveBeenCalledWith('user@mail.com', 'secret123');
    expect(mockNavigate).toHaveBeenCalledWith('/profile', { replace: true });
  });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('shows the error message when login fails', async () => {
  login.mockRejectedValue(new Error('Invalid email or password.'));
  renderAuthorization();

  fireEvent.change(screen.getByLabelText('email'), { target: { value: 'user@mail.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
  fireEvent.click(screen.getByRole('button', { name: 'Authorize' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  expect(mockNavigate).not.toHaveBeenCalled();
});
