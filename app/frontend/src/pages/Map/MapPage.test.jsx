import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import MapPage from './MapPage';
import {
  createExpedition,
  createFinding,
  getExpeditions,
  getFindingList,
} from '../../service/api.js';

vi.mock('../../service/api.js');

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="map-container">{children}</div>,
  TileLayer: () => null,
  Marker: ({ position, eventHandlers, children }) => (
    <div>
      <button
        type="button"
        data-testid="map-marker"
        onClick={() => eventHandlers?.click?.()}
      >
        {Array.isArray(position) ? position.join(',') : `${position.lat},${position.lng}`}
      </button>
      {children}
    </div>
  ),
  Popup: ({ children }) => <div>{children}</div>,
  useMapEvents: (handlers) => {
    window.__mockMapClick = handlers.click;
    return null;
  },
}));

function renderMap(initialEntry = '/map', currentUser = { id: 1, username: 'owl' }) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<Outlet context={{ currentUser }} />}>
          <Route path="/map" element={<MapPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const sampleExpedition = {
  id: 1,
  title: 'Carpathian Trek',
  description: 'Explore the peaks',
  kind: 'other',
  status: 'open',
  starts_at: '2027-01-10',
  ends_at: '2027-01-15',
  latitude: 48.16,
  longitude: 24.5,
  leader: 1,
};

const sampleFinding = {
  id: 2,
  title: 'Ancient Coin',
  description: 'Found near the river',
  type: 'unknown',
  found_at: '2026-12-20T10:00:00Z',
  latitude: 49.84,
  longitude: 24.03,
};

beforeEach(() => {
  vi.clearAllMocks();
  getExpeditions.mockResolvedValue([sampleExpedition]);
  getFindingList.mockResolvedValue([sampleFinding]);
});

test('loads expeditions and findings and renders markers', async () => {
  renderMap();

  expect(await screen.findByText('Map')).toBeInTheDocument();
  expect(screen.getAllByTestId('map-marker')).toHaveLength(2);
});

test('shows an error alert when map data fails to load', async () => {
  getExpeditions.mockRejectedValue(new Error('500'));
  getFindingList.mockResolvedValue([]);

  renderMap();

  expect(
    await screen.findByText('Failed to load map data. Please try again later.'),
  ).toBeInTheDocument();
});

test('filters markers using Show Expeditions and Show Findings checkboxes', async () => {
  renderMap();

  await screen.findByText('Map');
  expect(screen.getAllByTestId('map-marker')).toHaveLength(2);

  fireEvent.click(screen.getByLabelText('Show Findings'));
  expect(screen.getAllByTestId('map-marker')).toHaveLength(1);

  fireEvent.click(screen.getByLabelText('Show Expeditions'));
  expect(screen.queryAllByTestId('map-marker')).toHaveLength(0);
});

test('opens the sidebar when clicking a marker', async () => {
  renderMap();

  const markers = await screen.findAllByTestId('map-marker');
  fireEvent.click(markers[0]);

  expect(screen.getByText('Carpathian Trek')).toBeInTheDocument();
});

test('selects item from query params on load', async () => {
  renderMap('/map?id=2&type=finding');

  expect(await screen.findByText('Ancient Coin')).toBeInTheDocument();
});

test('shows custom pin popup when clicking the map and removes it', async () => {
  renderMap();
  await screen.findByText('Map');

  fireEvent.click(screen.getByTestId('map-container'));
  // Trigger mocked leaflet map click handler
  window.__mockMapClick({ latlng: { lat: 50.45, lng: 30.52 } });

  expect(await screen.findByText('50.4500, 30.5200')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Create expedition' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Create finding' })).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Remove pin' }));
  expect(screen.queryByText('50.4500, 30.5200')).not.toBeInTheDocument();
});

test('opens create expedition modal and submits valid form', async () => {
  createExpedition.mockResolvedValue({
    id: 99,
    title: 'New Expedition',
    description: 'Testing map creation',
    starts_at: '2029-01-10',
    ends_at: '2029-01-15',
    latitude: 50.45,
    longitude: 30.52,
    leader: 1,
  });

  renderMap();
  await screen.findByText('Map');

  window.__mockMapClick({ latlng: { lat: 50.45, lng: 30.52 } });
  await userEvent.click(await screen.findByRole('button', { name: 'Create expedition' }));

  const dialog = screen.getByRole('dialog');
  expect(dialog).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText(/title/i), 'New Expedition');
  await userEvent.type(screen.getByLabelText(/description/i), 'Testing map creation');
  await userEvent.type(screen.getByLabelText(/start/i), '2029-01-10');
  await userEvent.type(screen.getByLabelText(/end/i), '2029-01-15');
  const participants = screen.getByLabelText(/participants|members/i);
  await userEvent.clear(participants);
  await userEvent.type(participants, '5');

  fireEvent.submit(dialog.querySelector('form'));

  await waitFor(() => {
    expect(createExpedition).toHaveBeenCalled();
  });
  expect(await screen.findByText('Expedition created successfully.')).toBeInTheDocument();
});

test('opens create finding modal and validates empty submission', async () => {
  createFinding.mockResolvedValue({
    id: 100,
    title: 'Gold Ring',
    description: 'Shiny',
    type: 'unknown',
    found_at: '2027-01-01T10:00',
    latitude: 50.45,
    longitude: 30.52,
  });

  renderMap();
  await screen.findByText('Map');

  window.__mockMapClick({ latlng: { lat: 50.45, lng: 30.52 } });
  await userEvent.click(await screen.findByRole('button', { name: 'Create finding' }));

  const dialog = screen.getByRole('dialog');
  fireEvent.submit(dialog.querySelector('form'));

  expect(await screen.findByText(/Title is required/)).toBeInTheDocument();
  expect(createFinding).not.toHaveBeenCalled();
});
