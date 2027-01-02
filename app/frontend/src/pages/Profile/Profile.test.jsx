import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Profile from './Profile.jsx';
import {
  createTrade,
  editProfile,
  getBalance,
  getBalanceHistory,
  getMember,
  leaveBrotherhood,
} from '../../service/api.js';

vi.mock('../../service/api.js');

const mockMe = {
  id: 1,
  username: 'johndoe',
  first_name: 'John',
  last_name: 'Doe',
  email: 'john@example.com',
  gets_news: true,
  collection_visible: true,
  date_joined: '2026-01-01T10:00:00Z',
  last_login: '2026-12-20T12:00:00Z',
  cards: [
    { id: 101, name: 'My Card', rarity: 'common', type: 'unit', attack: 2, health: 3 },
  ],
  expeditions: [
    { id: 10, name: 'Old Cave', status: 'active' },
  ],
};

function renderProfile({ initialEntry = '/profile', currentUser = mockMe } = {}) {
  function Layout() {
    return <Outlet context={{ currentUser }} />;
  }

  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:id" element={<Profile />} />
        </Route>
        <Route path="/authorization" element={<div>Authorization page</div>} />
        <Route path="/duels" element={<div>Duels page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getBalance.mockResolvedValue({ balance: 50 });
  getBalanceHistory.mockResolvedValue([]);
});

test('renders current user profile with cards, expeditions, and actions', async () => {
  renderProfile();

  expect(await screen.findByText('John Doe')).toBeInTheDocument();
  expect(screen.getByText('@johndoe')).toBeInTheDocument();
  expect(screen.getAllByText('My Card').length).toBeGreaterThan(0);
  expect(screen.getByRole('link', { name: 'Old Cave' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Edit Profile' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Invite a Brother' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Leave the brotherhood' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Compromised' })).toBeInTheDocument();
  expect(await screen.findByText('50 coins')).toBeInTheDocument();
});

test('edits profile successfully and validates username', async () => {
  editProfile.mockResolvedValue({});
  renderProfile();

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Profile' }));

  const usernameInput = screen.getByLabelText('Username');
  await userEvent.clear(usernameInput);
  await userEvent.type(usernameInput, 'abc');
  await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  expect(await screen.findByText(/Username must be at least 5 characters long/)).toBeInTheDocument();
  expect(editProfile).not.toHaveBeenCalled();

  await userEvent.clear(usernameInput);
  await userEvent.type(usernameInput, 'validuser');
  await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => {
    expect(editProfile).toHaveBeenCalledWith(
      expect.objectContaining({ username: 'validuser', email: 'john@example.com' })
    );
  });
  expect(await screen.findByText('Changes saved successfully!')).toBeInTheDocument();
});

test('leaves brotherhood after entering password', async () => {
  leaveBrotherhood.mockResolvedValue({});
  renderProfile();

  await userEvent.click(await screen.findByRole('button', { name: 'Leave the brotherhood' }));
  await userEvent.click(screen.getAllByRole('button', { name: 'Leave the brotherhood' })[1]);

  expect(await screen.findByText('Password is required')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText('Password'), 'mypassword');
  await userEvent.click(screen.getAllByRole('button', { name: 'Leave the brotherhood' })[1]);

  await waitFor(() => {
    expect(leaveBrotherhood).toHaveBeenCalledWith('mypassword');
  });
  expect(await screen.findByText('Authorization page')).toBeInTheDocument();
});

test('renders another member profile with hidden collection and disabled duel', async () => {
  getMember.mockResolvedValue({
    id: 2,
    username: 'otheruser',
    first_name: 'Jane',
    last_name: 'Smith',
    collection_visible: false,
    date_joined: '2026-02-01T10:00:00Z',
    cards: [],
    expeditions: [],
  });

  renderProfile({ initialEntry: '/profile/2' });

  expect(await screen.findByText('Jane Smith')).toBeInTheDocument();
  expect(screen.getByText('This member hid their collection.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Challenge to Duel' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Send trade request' })).not.toBeInTheDocument();
});

test('sends a trade request to another member', async () => {
  getMember.mockResolvedValue({
    id: 2,
    username: 'trader',
    first_name: 'Bob',
    last_name: 'Trade',
    collection_visible: true,
    date_joined: '2026-02-01T10:00:00Z',
    cards: [
      { id: 201, name: 'Other Card', rarity: 'rare' },
    ],
    expeditions: [],
  });
  createTrade.mockResolvedValue({});

  renderProfile({ initialEntry: '/profile/2' });

  await userEvent.click(await screen.findByRole('button', { name: 'Send trade request' }));
  await userEvent.click(screen.getByRole('button', { name: 'Send Trade Request' }));
  expect(await screen.findByText('Select at least one card from both collections.')).toBeInTheDocument();

  const dialog = screen.getByRole('dialog', { name: 'Send trade request' });
  await userEvent.click(within(dialog).getByRole('button', { name: /My Card/i }));
  await userEvent.click(within(dialog).getByRole('button', { name: /Other Card/i }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Send Trade Request' }));

  await waitFor(() => {
    expect(createTrade).toHaveBeenCalledWith({
      receiver: 2,
      sender_items: [101],
      receiver_items: [201],
    });
  });
  expect(await screen.findByText('Trade request sent!')).toBeInTheDocument();
});

test('shows error alert when member fails to load', async () => {
  getMember.mockRejectedValue(new Error('500'));

  renderProfile({ initialEntry: '/profile/999' });

  expect(await screen.findByText('Failed to load profile. Please try again later.')).toBeInTheDocument();
});
