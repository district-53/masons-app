import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import DuelBoard from './DuelBoard.jsx';
import { getDuel, playDuelCard } from '../../service/api.js';

vi.mock('../../service/api.js');

const me = { id: 1, username: 'alice' };

const baseDuel = {
  id: 10,
  status: 'active',
  challenger: 1,
  opponent: 2,
  challenger_name: 'alice',
  opponent_name: 'bob',
  challenger_score: 0,
  opponent_score: 0,
  current_round: 1,
  total_rounds: 5,
  opponent_cards_left: 5,
  my_hand: [
    {
      played_round: null,
      card: {
        id: 101,
        name: 'Fire Mage',
        rarity: 'rare',
        attack: 4,
        health: 3,
        picture: '/mage.png',
      },
    },
  ],
  rounds: [
    {
      round_number: 1,
      resolved: false,
      challenger_played: false,
      opponent_played: false,
      challenger_card: null,
      opponent_card: null,
      winner: null,
    },
  ],
};

function renderDuelBoard() {
  function Layout() {
    return <Outlet context={{ currentUser: me }} />;
  }

  return render(
    <MemoryRouter initialEntries={['/duels/10']}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/duels/:id" element={<DuelBoard />} />
        </Route>
        <Route path="/duels" element={<div>Duels list</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

test('renders active duel board and plays a card', async () => {
  getDuel.mockResolvedValue(baseDuel);
  playDuelCard.mockResolvedValue({
    ...baseDuel,
    rounds: [
      {
        ...baseDuel.rounds[0],
        challenger_played: true,
        challenger_card: baseDuel.my_hand[0].card,
      },
    ],
  });

  renderDuelBoard();

  expect(await screen.findByText('Round 1 / 5')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Fire Mage/i }));

  await waitFor(() => {
    expect(playDuelCard).toHaveBeenCalledWith('10', 101);
  });
  expect(await screen.findByText('Waiting for bob to play their card...')).toBeInTheDocument();
});

test('renders finished duel winner banner', async () => {
  getDuel.mockResolvedValue({
    ...baseDuel,
    status: 'finished',
    challenger_score: 3,
    opponent_score: 2,
    winner: 1,
    winner_name: 'alice',
    my_hand: [],
    rounds: [],
  });

  renderDuelBoard();

  expect(await screen.findByText('Duel Finished')).toBeInTheDocument();
  expect(screen.getByText('Victory! You won the duel!')).toBeInTheDocument();
  expect(screen.getByText('Final Score: alice 3 — 2 bob')).toBeInTheDocument();
});

test('shows not found state when duel fails to load', async () => {
  getDuel.mockRejectedValue(new Error('404'));

  renderDuelBoard();

  expect(await screen.findByRole('button', { name: 'Back to Duels' })).toBeInTheDocument();
});
