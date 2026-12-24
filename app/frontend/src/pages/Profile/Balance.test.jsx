import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import Balance from './Balance';
import { getBalance, getBalanceHistory } from '../../service/api.js';

vi.mock('../../service/api.js');

test('shows the balance and its history', async () => {
  getBalance.mockResolvedValue({ balance: 110 });
  getBalanceHistory.mockResolvedValue([
    { id: 2, amount: 10, reason: 'daily', created_at: '2026-12-24T10:00:00Z' },
    { id: 1, amount: 100, reason: 'start', created_at: '2026-12-24T09:00:00Z' },
  ]);

  render(<Balance />);

  expect(await screen.findByText('110 coins')).toBeInTheDocument();
  expect(screen.getByText('Daily login')).toBeInTheDocument();
  expect(screen.getByText('+100')).toBeInTheDocument();
});

test('shows a message when the balance does not load', async () => {
  getBalance.mockRejectedValue(new Error('500'));
  getBalanceHistory.mockResolvedValue([]);

  render(<Balance />);

  expect(await screen.findByText('Could not load your balance.')).toBeInTheDocument();
});
