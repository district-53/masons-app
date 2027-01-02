import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import MemberSearch from './MemberSearch.jsx';
import { getMembers } from '../../service/api.js';

vi.mock('../../service/api.js');

function renderMemberSearch() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <MemberSearch />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getMembers.mockResolvedValue([]);
});

test('shows initial hint when query is shorter than 3 characters', () => {
  renderMemberSearch();

  expect(screen.getByText('Type 3+ characters to find members')).toBeInTheDocument();
});

test('searches members after debounce when query has 3+ characters', async () => {
  getMembers.mockResolvedValue([
    { id: 2, username: 'crow', first_name: 'Corvus', last_name: 'Corax' },
  ]);

  renderMemberSearch();

  fireEvent.change(screen.getByLabelText('Member name'), { target: { value: 'cro' } });

  expect(await screen.findByText('crow')).toBeInTheDocument();
  expect(getMembers).toHaveBeenCalledWith('cro');
  expect(screen.getByText('Corvus Corax')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
});

test('shows an error when member search fails', async () => {
  getMembers.mockRejectedValue(new Error('Network error'));

  renderMemberSearch();

  fireEvent.change(screen.getByLabelText('Member name'), { target: { value: 'owl' } });

  expect(
    await screen.findByText('Failed to load members. Please try again.'),
  ).toBeInTheDocument();
});
