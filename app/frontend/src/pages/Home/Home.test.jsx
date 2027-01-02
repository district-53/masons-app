import { render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Home from './Home';
import { getMembers, getTradeRequests, getVoting } from '../../service/api.js';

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
  getVoting.mockRejectedValue({ status: 404 });
});

test('renders member search and trade requests sections', async () => {
  renderHome();

  expect(await screen.findByText('No trade requests found.')).toBeInTheDocument();
  expect(screen.getByText('Type 3+ characters to find members')).toBeInTheDocument();
});
