import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Duels from './Duels.jsx';
import {
  acceptDuel,
  createDuel,
  declineDuel,
  getMemberCollection,
  getMembers,
  listDuels,
} from '../../service/api.js';

vi.mock('../../service/api.js');

const me = { id: 1, username: 'alice' };
const members = [
  { id: 1, username: 'alice' },
  { id: 2, username: 'bob' },
];
const fiveCards = [1, 2, 3, 4, 5].map((i) => ({
  card: {
    id: i,
    name: `Card ${i}`,
    rarity: 'common',
    attack: i,
    health: i + 1,
    picture: `/card-${i}.png`,
  },
}));

function renderDuels(initialEntry = '/duels') {
  function Layout() {
    return <Outlet context={{ currentUser: me }} />;
  }

  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/duels" element={<Duels />} />
        </Route>
        <Route path="/duels/:id" element={<div>Duel board page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getMembers.mockResolvedValue(members);
  getMemberCollection.mockResolvedValue(fiveCards);
});

test('renders active, incoming, sent, and finished duels', async () => {
  listDuels.mockResolvedValue([
    {
      id: 10,
      status: 'active',
      challenger: 1,
      opponent: 2,
      challenger_name: 'alice',
      opponent_name: 'bob',
      current_round: 2,
      total_rounds: 5,
      challenger_score: 1,
      opponent_score: 0,
    },
    {
      id: 11,
      status: 'pending',
      challenger: 2,
      opponent: 1,
      challenger_name: 'bob',
      opponent_name: 'alice',
      total_rounds: 5,
    },
    {
      id: 12,
      status: 'pending',
      challenger: 1,
      opponent: 2,
      challenger_name: 'alice',
      opponent_name: 'bob',
      total_rounds: 5,
    },
    {
      id: 13,
      status: 'finished',
      challenger: 1,
      opponent: 2,
      challenger_name: 'alice',
      opponent_name: 'bob',
      challenger_score: 3,
      opponent_score: 2,
      winner: 1,
    },
  ]);

  renderDuels();

  expect(await screen.findByText('Active Duels (1)')).toBeInTheDocument();
  expect(screen.getByText('Incoming Challenges (1)')).toBeInTheDocument();
  expect(screen.getByText('Sent Challenges (1)')).toBeInTheDocument();
  expect(screen.getByText('Finished Duels (1)')).toBeInTheDocument();
  expect(screen.getByText('Victory')).toBeInTheDocument();
});

test('declines an incoming challenge and reloads list', async () => {
  listDuels.mockResolvedValue([
    {
      id: 11,
      status: 'pending',
      challenger: 2,
      opponent: 1,
      challenger_name: 'bob',
      opponent_name: 'alice',
      total_rounds: 5,
    },
  ]);
  declineDuel.mockResolvedValue({});

  renderDuels();

  await userEvent.click(await screen.findByRole('button', { name: 'Decline' }));

  await waitFor(() => {
    expect(declineDuel).toHaveBeenCalledWith(11);
  });
  expect(listDuels).toHaveBeenCalledTimes(2);
});

test('opens accept modal, picks 5 cards, and starts duel', async () => {
  listDuels.mockResolvedValue([
    {
      id: 11,
      status: 'pending',
      challenger: 2,
      opponent: 1,
      challenger_name: 'bob',
      opponent_name: 'alice',
      total_rounds: 5,
    },
  ]);
  acceptDuel.mockResolvedValue({ id: 11 });

  renderDuels();

  await userEvent.click(await screen.findByRole('button', { name: 'Accept' }));
  expect(screen.getByRole('dialog', { name: 'Accept Challenge from bob' })).toBeInTheDocument();

  for (let i = 1; i <= 5; i++) {
    await userEvent.click(screen.getByRole('button', { name: new RegExp(`Card ${i}`) }));
  }

  await userEvent.click(screen.getByRole('button', { name: 'Start Duel' }));

  await waitFor(() => {
    expect(acceptDuel).toHaveBeenCalledWith(11, [1, 2, 3, 4, 5]);
  });
  expect(await screen.findByText('Duel board page')).toBeInTheDocument();
});

test('opens create modal from opponent query param and sends challenge', async () => {
  listDuels.mockResolvedValue([]);
  createDuel.mockResolvedValue({ id: 99 });

  renderDuels('/duels?opponent=2');

  expect(await screen.findByRole('dialog', { name: 'Challenge bob to a Duel' })).toBeInTheDocument();

  for (let i = 1; i <= 5; i++) {
    await userEvent.click(screen.getByRole('button', { name: new RegExp(`Card ${i}`) }));
  }

  await userEvent.click(screen.getByRole('button', { name: 'Send Challenge' }));

  await waitFor(() => {
    expect(createDuel).toHaveBeenCalledWith(2, [1, 2, 3, 4, 5]);
  });
  expect(await screen.findByText('Duel board page')).toBeInTheDocument();
});
