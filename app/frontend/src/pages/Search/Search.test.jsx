import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Search from './Search';
import { getMembers } from '../../service/api.js';

vi.mock('../../service/api.js');

function renderSearch(initialEntry = '/search?query=owl') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/search" element={<Search />} />
        <Route path="/profile/:id" element={<div>Profile page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

test('shows the rank of a member', async () => {
  getMembers.mockResolvedValue([{ id: 1, username: 'jon', rank: 'silver' }]);

  render(<Search />, { wrapper: MemoryRouter });

  expect(await screen.findByText('silver')).toHaveClass('ui-badge--silver');
});

test('renders search results with links and full names', async () => {
  getMembers.mockResolvedValue([
    { id: 1, username: 'owl', first_name: 'Night', last_name: 'Owl' },
    { id: 2, username: 'owl2', first_name: '', last_name: '' },
  ]);


  renderSearch();

  expect(await screen.findByText('Search Results for "owl"')).toBeInTheDocument();
  expect(screen.getByText('owl').closest('a')).toHaveAttribute('href', '/profile/1');
  expect(screen.getByText('Night Owl')).toBeInTheDocument();
  expect(screen.getByText('owl2')).toBeInTheDocument();
});

test('renders empty state when no results found', async () => {
  getMembers.mockResolvedValue([]);

  renderSearch('/search?query=nobody');

  expect(await screen.findByText('No results found.')).toBeInTheDocument();
});

test('renders error alert when search fails', async () => {
  getMembers.mockRejectedValue(new Error('Server down'));

  renderSearch();

  expect(await screen.findByText('Error: Server down')).toBeInTheDocument();
});

test('shows hint and alerts when submitting query shorter than 3 chars', async () => {
  getMembers.mockResolvedValue([]);
  const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

  renderSearch('/search?query=');

  const input = await screen.findByLabelText('Member name');
  await userEvent.type(input, 'ab');

  expect(screen.getByText('Enter at least 3 characters to search')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(alertSpy).toHaveBeenCalledWith('Please enter at least 3 characters to search.');
  alertSpy.mockRestore();
});

test('updates query params when searching with 3+ characters', async () => {
  getMembers.mockResolvedValue([]);

  renderSearch('/search?query=');

  const input = await screen.findByLabelText('Member name');
  await userEvent.type(input, 'mason');
  await userEvent.click(screen.getByRole('button', { name: 'Search' }));

  await waitFor(() => {
    expect(getMembers).toHaveBeenCalledWith('mason');
  });
  expect(await screen.findByText('Search Results for "mason"')).toBeInTheDocument();

});
