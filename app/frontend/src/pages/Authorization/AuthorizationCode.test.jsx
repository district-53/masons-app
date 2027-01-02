import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import AuthorizationCode from './AuthorizationCode';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

let fetchSpy;

beforeEach(() => {
  vi.clearAllMocks();
  fetchSpy = vi.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  fetchSpy.mockRestore();
});

function renderAuthorizationCode(initialEntry = '/gate?invite=abc-123') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthorizationCode />
    </MemoryRouter>,
  );
}

test('shows a message when invite parameter is missing', () => {
  renderAuthorizationCode('/gate');

  expect(screen.getByText('No invite')).toBeInTheDocument();
  expect(screen.getByText('Open the link from your invite email to enter.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Enter Code' })).not.toBeInTheDocument();
});

test('shows an error when the code is empty', () => {
  renderAuthorizationCode();

  fireEvent.click(screen.getByRole('button', { name: 'Enter Code' }));

  expect(screen.getByRole('alert')).toHaveTextContent('Enter the code from your invite email.');
  expect(fetchSpy).not.toHaveBeenCalled();
});

test('submits the code and navigates to the invite page on success', async () => {
  fetchSpy.mockResolvedValue({ ok: true, status: 200 });
  renderAuthorizationCode();

  fireEvent.change(screen.getByLabelText('Secret Code'), { target: { value: 'XYZ789' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enter Code' }));

  await waitFor(() => {
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/gate\/$/),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ invite: 'abc-123', password: 'XYZ789' }),
      }),
    );
    expect(mockNavigate).toHaveBeenCalledWith('/invite/abc-123', { replace: true });
  });
});

test('shows an error for a wrong code (400)', async () => {
  fetchSpy.mockResolvedValue({ ok: false, status: 400 });
  renderAuthorizationCode();

  fireEvent.change(screen.getByLabelText('Secret Code'), { target: { value: 'BADCOD' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enter Code' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Wrong code. Please try again.');
  expect(mockNavigate).not.toHaveBeenCalled();
});

test('shows an error when the invite link is no longer valid (404)', async () => {
  fetchSpy.mockResolvedValue({ ok: false, status: 404 });
  renderAuthorizationCode();

  fireEvent.change(screen.getByLabelText('Secret Code'), { target: { value: 'XYZ789' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enter Code' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'This invite link is no longer valid. Ask a member for a new invite.',
  );
});

test('shows a generic error for other HTTP errors', async () => {
  fetchSpy.mockResolvedValue({ ok: false, status: 500 });
  renderAuthorizationCode();

  fireEvent.change(screen.getByLabelText('Secret Code'), { target: { value: 'XYZ789' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enter Code' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong. Please try again later.',
  );
});

test('shows a network error when fetch rejects', async () => {
  fetchSpy.mockRejectedValue(new TypeError('Failed to fetch'));
  renderAuthorizationCode();

  fireEvent.change(screen.getByLabelText('Secret Code'), { target: { value: 'XYZ789' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enter Code' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'The server is not reachable. Please try again later.',
  );
});
