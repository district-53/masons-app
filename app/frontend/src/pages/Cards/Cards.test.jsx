import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import Cards from './Cards';
import { getCardsCatalogue, getMe } from '../../service/api.js';

vi.mock('../../service/api.js');

beforeEach(async () => {
  getCardsCatalogue.mockResolvedValue([
    { id: 1, name: 'Viy', rarity: 'rare', type: 'creature', attack: 4, health: 7 },
    { id: 2, name: 'Mavka', rarity: 'common', type: 'creature', attack: 3, health: 2 },
  ]);
  getMe.mockResolvedValue({ cards: [{ id: 1, story: 'He sleeps.' }, { id: 1, story: 'He sleeps.' }] });

  render(<Cards />);
  await screen.findByText('1 / 2 cards');
});

test('shows the number of copies, and missing cards are grey', () => {
  expect(screen.getByText('×2')).toBeInTheDocument();
  expect(screen.getByAltText('Viy').closest('.cards-item--missing')).toBeNull();
  expect(screen.getByAltText('Mavka').closest('.cards-item--missing')).not.toBeNull();
});

test('filters cards by rarity', () => {
  fireEvent.click(screen.getByText('common', { selector: '.cards-filters button' }));

  expect(screen.getByAltText('Mavka')).toBeInTheDocument();
  expect(screen.queryByAltText('Viy')).not.toBeInTheDocument();
});
