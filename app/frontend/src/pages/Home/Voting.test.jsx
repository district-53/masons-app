import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Voting from './Voting.jsx';
import { createVoting, getVoting, voteNo, voteYes } from '../../service/api.js';

vi.mock('../../service/api.js');

function renderVoting(currentUser = { id: 1, username: 'owl', rank: 'silver' }) {
  return render(
    <MemoryRouter>
      <Voting currentUser={currentUser} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

test('shows empty state and start button for non-gold user when no active voting', async () => {
  getVoting.mockRejectedValue({ status: 404 });

  renderVoting({ id: 1, username: 'owl', rank: 'bronze' });

  expect(await screen.findByText('No active rank voting right now.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Start promotion voting' })).toBeInTheDocument();
});

test('hides start button for gold user when no active voting', async () => {
  getVoting.mockRejectedValue({ status: 404 });

  renderVoting({ id: 1, username: 'owl', rank: 'gold' });

  expect(await screen.findByText('No active rank voting right now.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Start promotion voting' })).not.toBeInTheDocument();
});

test('starts a voting and reloads voting state', async () => {
  getVoting
    .mockRejectedValueOnce({ status: 404 })
    .mockResolvedValueOnce({
      id: 5,
      member: 1,
      member_username: 'owl',
      target_rank: 'silver',
      status: 'active',
      total_members: 4,
      required_votes: 3,
      vote_yes: 1,
      vote_no: 0,
      voted: true,
      expires_at: '2027-01-04T12:00:00Z',
    });
  createVoting.mockResolvedValue({ voting_id: 5, status: 'active' });

  renderVoting({ id: 1, username: 'owl', rank: 'bronze' });

  fireEvent.click(await screen.findByRole('button', { name: 'Start promotion voting' }));

  await waitFor(() => {
    expect(createVoting).toHaveBeenCalledTimes(1);
    expect(screen.getByText('owl')).toBeInTheDocument();
    expect(screen.getByText('Yes: 1')).toBeInTheDocument();
    expect(screen.getByText('Not voted: 3')).toBeInTheDocument();
  });
});

test('shows progress bar and allows eligible user to vote', async () => {
  const activeVoting = {
    id: 7,
    member: 2,
    member_username: 'crow',
    target_rank: 'silver',
    status: 'active',
    total_members: 4,
    required_votes: 3,
    vote_yes: 1,
    vote_no: 0,
    voted: false,
    expires_at: '2027-01-04T12:00:00Z',
  };
  getVoting
    .mockResolvedValueOnce(activeVoting)
    .mockResolvedValueOnce({ ...activeVoting, vote_yes: 2, voted: true });
  voteYes.mockResolvedValue({ status: 'active' });

  renderVoting({ id: 1, username: 'owl', rank: 'silver' });

  expect(await screen.findByRole('progressbar', { name: 'Voting progress' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'crow' })).toHaveAttribute('href', '/profile/2');

  fireEvent.click(screen.getByRole('button', { name: 'Vote Yes' }));

  await waitFor(() => {
    expect(voteYes).toHaveBeenCalledTimes(1);
    expect(screen.getByText('You have already voted.')).toBeInTheDocument();
    expect(screen.getByText('Yes: 2')).toBeInTheDocument();
  });
});

test('shows already voted message instead of buttons when voted is true', async () => {
  getVoting.mockResolvedValue({
    id: 8,
    member: 2,
    member_username: 'crow',
    target_rank: 'silver',
    status: 'active',
    total_members: 4,
    required_votes: 3,
    vote_yes: 2,
    vote_no: 1,
    voted: true,
    expires_at: '2027-01-04T12:00:00Z',
  });

  renderVoting({ id: 1, username: 'owl', rank: 'silver' });

  expect(await screen.findByText('You have already voted.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Vote Yes' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Vote No' })).not.toBeInTheDocument();
  expect(screen.getByText('Yes: 2')).toBeInTheDocument();
  expect(screen.getByText('No: 1')).toBeInTheDocument();
  expect(screen.getByText('Not voted: 1')).toBeInTheDocument();
});
