import { fireEvent, render, screen } from '@testing-library/react';
import GameCard from './GameCard';

test('shows stats on the front and the story on the back', () => {
  render(<GameCard name="Viy" rarity="rare" type="creature" attack={4} health={7} description="Do not help." story="He sleeps under a church." />);
  const card = screen.getByRole('button');
  expect(card).toHaveTextContent('4 attack');
  expect(card).toHaveAttribute('aria-pressed', 'false');

  fireEvent.click(card);

  expect(card).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('He sleeps under a church.')).toBeInTheDocument();
});

test('shows a boost with a plus', () => {
  render(<GameCard name="Fern Flower" rarity="epic" type="buff" attack={3} health={3} description="Blooms once a year." />);

  expect(screen.getByRole('button')).toHaveTextContent('+3 attack');
  expect(screen.getByText('Get this card to read its story.')).toBeInTheDocument();
});
