import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Search from './Search';
import { getMembers } from '../../service/api.js';

vi.mock('../../service/api.js');

test('shows the rank of a member', async () => {
  getMembers.mockResolvedValue([{ id: 1, username: 'jon', rank: 'silver' }]);

  render(<Search />, { wrapper: MemoryRouter });

  expect(await screen.findByText('silver')).toHaveClass('ui-badge--silver');
});
