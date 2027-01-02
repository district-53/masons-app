import { vi } from 'vitest';
import fetchFromApi from '../utils/fetch.js';
import {
  acceptDuel,
  acceptTrade,
  cancelExpedition,
  checkInvite,
  commentOnExpedition,
  createDuel,
  createExpedition,
  createFinding,
  createInvite,
  createTrade,
  declineDuel,
  declineTrade,
  deleteExpedition,
  deleteFinding,
  editProfile,
  getBalance,
  getBalanceHistory,
  getCardsCatalogue,
  getDuel,
  getExpedition,
  getExpeditions,
  getFinding,
  getFindingList,
  getMe,
  getMember,
  getMemberCollection,
  getMembers,
  getTradeRequests,
  joinExpedition,
  leaveBrotherhood,
  leaveExpedition,
  listDuels,
  login,
  logout,
  pickCard,
  playDuelCard,
  register,
  rejectTrade,
  wipeSite,
} from './api.js';

vi.mock('../utils/fetch.js', () => ({
  default: vi.fn().mockResolvedValue({}),
}));

beforeEach(() => {
  vi.clearAllMocks();
  document.cookie = 'csrftoken=test-csrf; path=/';
  global.fetch = vi.fn();
});

test('auth endpoints call fetchFromApi', async () => {
  await login('a@b.com', 'pass');
  await logout();
  await editProfile({ username: 'john' });
  await register('john', 'pass');
  await wipeSite('secret');

  expect(fetchFromApi).toHaveBeenCalledWith(
    expect.any(String),
    'auth/login/',
    expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'a@b.com', password: 'pass' }) })
  );
  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'auth/logout/', expect.objectContaining({ method: 'POST' }));
  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'auth/me/', expect.objectContaining({ method: 'POST' }));
  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'auth/register/', expect.objectContaining({ method: 'POST' }));
  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'auth/wipe/', expect.objectContaining({ method: 'POST' }));
});

test('expedition and finding endpoints call fetchFromApi', async () => {
  const formData = new FormData();
  await getExpeditions();
  await getExpedition(1);
  await createExpedition({ name: 'Cave' });
  await createExpedition(formData);
  await joinExpedition(1, 10);
  await pickCard(1, 2);
  await leaveExpedition(1);
  await cancelExpedition(1);
  await deleteExpedition(1);
  await commentOnExpedition(1, 'hi');
  await getFindingList();
  await getFinding(3);
  await createFinding({ title: 'Coin' });
  await createFinding(formData);
  await deleteFinding(3);

  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'expeditions/1/join/', expect.objectContaining({ method: 'POST' }));
  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'expeditions/1/delete/', expect.objectContaining({ method: 'DELETE' }));
  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'findings/3/delete/', expect.objectContaining({ method: 'DELETE' }));
});

test('members, cards, trades, balance, duels, and invites endpoints', async () => {
  await checkInvite('tok');
  await getMe();
  await getMember(5);
  await getMembers();
  await getMembers('john');
  await getCardsCatalogue();
  await getMemberCollection(5);
  await createTrade({ a: 1 });
  await acceptTrade(1);
  await rejectTrade(1);
  await declineTrade(1);
  await getTradeRequests();
  await getBalance();
  await getBalanceHistory();
  await listDuels();
  await getDuel(7);
  await createDuel(2, [1, 2]);
  await acceptDuel(7, [3, 4]);
  await declineDuel(7);
  await playDuelCard(7, 3);

  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'members/?search=john', { credentials: 'include' });
  expect(fetchFromApi).toHaveBeenCalledWith(expect.any(String), 'duels/7/play/', expect.objectContaining({ method: 'POST' }));
});

test('createInvite sends POST with CSRF token', async () => {
  global.fetch.mockResolvedValue({ status: 201 });

  await createInvite('new@example.com');

  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('/invites/'),
    expect.objectContaining({
      method: 'POST',
      credentials: 'include',
      headers: expect.objectContaining({ 'X-CSRFToken': 'test-csrf' }),
      body: JSON.stringify({ email: 'new@example.com' }),
    })
  );
});

test('leaveBrotherhood resolves on ok and throws on error', async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });
  await expect(leaveBrotherhood('pw')).resolves.toBeUndefined();

  global.fetch.mockResolvedValueOnce({
    ok: false,
    json: async () => ({ detail: 'Wrong password' }),
  });
  await expect(leaveBrotherhood('bad')).rejects.toThrow('Wrong password');
});
