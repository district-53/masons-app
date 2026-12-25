import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import Rewards from './Rewards';

const expedition = {
  participants: [
    { member: 1, username: 'owl', investment: 30, card_picked: false },
    { member: 2, username: 'crow', investment: 10, card_picked: false },
  ],
  reward_cards: [
    { id: 7, card: { name: 'Viy', rarity: 'rare', type: 'creature', attack: 4, health: 7 } },
  ],
  picker: 1,
  pick_until: '2026-12-26T10:00:00Z',
};

test('the member whose turn it is picks a card', () => {
  const onPick = vi.fn();
  render(<Rewards expedition={expedition} currentUserId={1} onPick={onPick} />);

  fireEvent.click(screen.getByText('Pick this card'));

  expect(onPick).toHaveBeenCalledWith(7);
});

test('other members only see whose turn it is', () => {
  render(<Rewards expedition={expedition} currentUserId={2} onPick={vi.fn()} />);

  expect(screen.getByText(/owl is picking a card/)).toBeInTheDocument();
  expect(screen.queryByText('Pick this card')).not.toBeInTheDocument();
});
