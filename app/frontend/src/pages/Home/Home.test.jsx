import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Home from './Home';
import {
  acceptTrade,
  declineTrade,
  getMembers,
  getTradeRequests,
  rejectTrade,
} from '../../service/api.js';

vi.mock('../../service/api.js');

function renderHome(currentUser = { id: 1, username: 'owl' }) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<Outlet context={{ currentUser }} />}>
          <Route path="/" element={<Home />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getTradeRequests.mockResolvedValue([]);
  getMembers.mockResolvedValue([]);
});

test('shows empty state when there are no trade requests', async () => {
  renderHome();

  expect(await screen.findByText('No trade requests found.')).toBeInTheDocument();
  expect(screen.getByText('Type 3+ characters to find members')).toBeInTheDocument();
});

test('searches members after debounce when query has 3+ characters', async () => {
  getMembers.mockResolvedValue([
    { id: 2, username: 'crow', first_name: 'Corvus', last_name: 'Corax' },
  ]);

  renderHome();

  fireEvent.change(screen.getByLabelText('Member name'), { target: { value: 'cro' } });

  expect(await screen.findByText('crow')).toBeInTheDocument();
  expect(getMembers).toHaveBeenCalledWith('cro');
  expect(screen.getByText('Corvus Corax')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
});

test('shows an error when member search fails', async () => {
  getMembers.mockRejectedValue(new Error('Network error'));

  renderHome();

  fireEvent.change(screen.getByLabelText('Member name'), { target: { value: 'owl' } });

  expect(
    await screen.findByText('Failed to load members. Please try again.'),
  ).toBeInTheDocument();
});

test('accepts an incoming pending trade request', async () => {
  const incoming = {
    id: 10,
    sender: 2,
    receiver: 1,
    accepted: null,
    sender_items: [{ id: 1, card: { id: 1, name: 'Viy', rarity: 'rare', type: 'creature', attack: 4, health: 7 } }],
    receiver_items: [{ id: 6, card: { id: 6, name: 'Mavka', rarity: 'common', type: 'creature', attack: 3, health: 2 } }],
  };
  getTradeRequests.mockResolvedValue([incoming]);
  acceptTrade.mockResolvedValue({ ...incoming, accepted: true });

  renderHome({ id: 1, username: 'owl' });

  fireEvent.click(await screen.findByText('Incoming trade #10'));
  expect(screen.getByText('Trade Request #10')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Accept' }));

  await waitFor(() => {
    expect(acceptTrade).toHaveBeenCalledWith(10);
    expect(screen.getByText('Accepted')).toBeInTheDocument();
  });
});

test('rejects an incoming pending trade request', async () => {
  const incoming = {
    id: 11,
    sender: 2,
    receiver: 1,
    accepted: null,
    sender_items: [
      { id: 2, card: { id: 2, name: 'Mavka', rarity: 'common', type: 'creature', attack: 3, health: 2 } },
    ],
    receiver_items: [
      { id: 3, card: { id: 3, name: 'Viy', rarity: 'rare', type: 'creature', attack: 4, health: 7 } },
    ],
  };
  getTradeRequests.mockResolvedValue([incoming]);
  rejectTrade.mockResolvedValue({ ...incoming, accepted: false });

  renderHome({ id: 1, username: 'owl' });

  fireEvent.click(await screen.findByText('Incoming trade #11'));
  fireEvent.click(screen.getByRole('button', { name: 'Reject' }));

  await waitFor(() => {
    expect(rejectTrade).toHaveBeenCalledWith(11);
    expect(screen.getByText('Rejected')).toBeInTheDocument();
  });
});

test('declines and removes an outgoing pending trade request', async () => {
  const outgoing = {
    id: 12,
    sender: 1,
    receiver: 2,
    accepted: null,
    sender_items: [
      { id: 4, card: { id: 4, name: 'Viy', rarity: 'rare', type: 'creature', attack: 4, health: 7 } },
    ],
    receiver_items: [
      { id: 5, card: { id: 5, name: 'Mavka', rarity: 'common', type: 'creature', attack: 3, health: 2 } },
    ],
  };
  getTradeRequests.mockResolvedValue([outgoing]);
  declineTrade.mockResolvedValue({});

  renderHome({ id: 1, username: 'owl' });

  fireEvent.click(await screen.findByText('Outgoing trade #12'));
  fireEvent.click(screen.getByRole('button', { name: 'Decline' }));

  await waitFor(() => {
    expect(declineTrade).toHaveBeenCalledWith(12);
    expect(screen.queryByText('Outgoing trade #12')).not.toBeInTheDocument();
  });
});
