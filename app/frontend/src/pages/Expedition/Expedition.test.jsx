import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Expedition from './Expedition';
import {
  cancelExpedition,
  commentOnExpedition,
  getExpedition,
  getMe,
  joinExpedition,
  leaveExpedition,
} from '../../service/api.js';

vi.mock('../../service/api.js');

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="expedition-map">{children}</div>,
  TileLayer: () => null,
  Marker: () => <div data-testid="expedition-marker" />,
}));

const baseExpedition = {
  id: 5,
  title: 'Dnipro Ruins',
  description: 'Search the old fortress.',
  kind: 'other',
  status: 'open',
  leader: 99,
  joined: false,
  starts_at: '2027-05-01T10:00:00Z',
  ends_at: '2027-05-05T10:00:00Z',
  participants_count: 1,
  max_members: 5,
  latitude: 48.46,
  longitude: 35.04,
  participants: [],
  reward_cards: [],
  picker: null,
  pick_until: null,
  comments: [],
};

function renderExpedition() {
  return render(
    <MemoryRouter initialEntries={['/expedition/5']}>
      <Routes>
        <Route path="/expedition/:id" element={<Expedition />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getMe.mockResolvedValue({ id: 1, username: 'owl' });
  getExpedition.mockResolvedValue(baseExpedition);
});

test('loads and displays expedition details', async () => {
  renderExpedition();

  expect(await screen.findByText('Dnipro Ruins')).toBeInTheDocument();
  expect(screen.getByText('Search the old fortress.')).toBeInTheDocument();
  expect(screen.getByText('1 / 5')).toBeInTheDocument();
  expect(screen.getByTestId('expedition-map')).toBeInTheDocument();
});

test('shows an error when expedition fails to load', async () => {
  getExpedition.mockRejectedValue(new Error('500'));

  renderExpedition();

  expect(
    await screen.findByText('Failed to load expedition. Please try again later.'),
  ).toBeInTheDocument();
});

test('allows a user to join an open expedition', async () => {
  joinExpedition.mockResolvedValue({});
  getExpedition
    .mockResolvedValueOnce(baseExpedition)
    .mockResolvedValueOnce({ ...baseExpedition, joined: true, participants_count: 2 });

  renderExpedition();
  await screen.findByText('Dnipro Ruins');

  fireEvent.click(screen.getByRole('button', { name: 'Join Expedition' }));

  await waitFor(() => {
    expect(joinExpedition).toHaveBeenCalledWith('5', 10);
    expect(screen.getByRole('button', { name: 'Leave' })).toBeInTheDocument();
  });
});

test('allows a joined user to leave an expedition', async () => {
  leaveExpedition.mockResolvedValue({});
  getExpedition
    .mockResolvedValueOnce({ ...baseExpedition, joined: true })
    .mockResolvedValueOnce({ ...baseExpedition, joined: false });

  renderExpedition();
  await screen.findByText('Dnipro Ruins');

  fireEvent.click(screen.getByRole('button', { name: 'Leave' }));

  await waitFor(() => {
    expect(leaveExpedition).toHaveBeenCalledWith('5');
    expect(screen.getByRole('button', { name: 'Join Expedition' })).toBeInTheDocument();
  });
});

test('allows the leader to cancel an active expedition', async () => {
  getMe.mockResolvedValue({ id: 99, username: 'leader' });
  cancelExpedition.mockResolvedValue({});
  getExpedition
    .mockResolvedValueOnce(baseExpedition)
    .mockResolvedValueOnce({ ...baseExpedition, status: 'cancelled' });

  renderExpedition();
  await screen.findByText('Dnipro Ruins');

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  await waitFor(() => {
    expect(cancelExpedition).toHaveBeenCalledWith('5');
    expect(screen.getByText('cancelled')).toBeInTheDocument();
  });
});

test('adds a comment to the expedition', async () => {
  commentOnExpedition.mockResolvedValue({
    id: 1,
    author_username: 'owl',
    text: 'I am bringing lanterns.',
    created_at: '2026-12-29T12:00:00Z',
  });

  renderExpedition();
  await screen.findByText('Dnipro Ruins');

  fireEvent.change(screen.getByPlaceholderText('Write a comment...'), {
    target: { value: 'I am bringing lanterns.' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Post' }));

  expect(await screen.findByText('I am bringing lanterns.')).toBeInTheDocument();
  expect(commentOnExpedition).toHaveBeenCalledWith(5, 'I am bringing lanterns.');
});
