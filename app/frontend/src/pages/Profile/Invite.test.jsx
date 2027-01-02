import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import Invite from './Invite.jsx';
import { createInvite } from '../../service/api.js';

vi.mock('../../service/api.js');

beforeEach(() => {
  vi.clearAllMocks();
});

test('validates empty email before sending', async () => {
  render(<Invite isOpen={true} onClose={vi.fn()} />);

  await userEvent.click(screen.getByRole('button', { name: 'Send Invite' }));

  expect(screen.getByText('Enter an email.')).toBeInTheDocument();
  expect(createInvite).not.toHaveBeenCalled();
});

test('shows success message on 201 response', async () => {
  createInvite.mockResolvedValue({
    status: 201,
    json: async () => ({ email: 'new@example.com' }),
  });

  render(<Invite isOpen={true} onClose={vi.fn()} />);

  await userEvent.type(screen.getByLabelText('Email'), 'new@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Send Invite' }));

  expect(await screen.findByText('Invite sent to new@example.com.')).toBeInTheDocument();
  expect(screen.getByLabelText('Email')).toHaveValue('');
});

test('shows validation error on 400 response', async () => {
  createInvite.mockResolvedValue({
    status: 400,
    json: async () => ({ email: ['Already invited.'] }),
  });

  render(<Invite isOpen={true} onClose={vi.fn()} />);

  await userEvent.type(screen.getByLabelText('Email'), 'taken@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Send Invite' }));

  expect(await screen.findByText('Already invited.')).toBeInTheDocument();
});

test('shows auth error on 403 response', async () => {
  createInvite.mockResolvedValue({
    status: 403,
    json: async () => ({}),
  });

  render(<Invite isOpen={true} onClose={vi.fn()} />);

  await userEvent.type(screen.getByLabelText('Email'), 'a@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Send Invite' }));

  expect(await screen.findByText('Log in to invite brothers.')).toBeInTheDocument();
});

test('shows fallback error when server is unreachable', async () => {
  createInvite.mockRejectedValue(new Error('Network error'));

  render(<Invite isOpen={true} onClose={vi.fn()} />);

  await userEvent.type(screen.getByLabelText('Email'), 'a@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Send Invite' }));

  await waitFor(() => {
    expect(screen.getByText('The server is not reachable. Please try again later.')).toBeInTheDocument();
  });
});
