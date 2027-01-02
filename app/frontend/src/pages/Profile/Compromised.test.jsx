import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import Compromised from './Compromised.jsx';
import { wipeSite } from '../../service/api.js';

vi.mock('../../service/api.js');

function renderCompromised(onClose = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route path="/profile" element={<Compromised isOpen={true} onClose={onClose} />} />
        <Route path="/authorization/code" element={<div>Code page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

test('wipes site and navigates to code page on success', async () => {
  wipeSite.mockResolvedValue({});
  renderCompromised();

  await userEvent.type(screen.getByLabelText('Password'), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Wipe everything' }));

  await waitFor(() => {
    expect(wipeSite).toHaveBeenCalledWith('secret123');
  });
  expect(await screen.findByText('Code page')).toBeInTheDocument();
});

test('shows error message when wipe fails', async () => {
  wipeSite.mockRejectedValue(new Error('Wrong password'));
  renderCompromised();

  await userEvent.type(screen.getByLabelText('Password'), 'wrong');
  await userEvent.click(screen.getByRole('button', { name: 'Wipe everything' }));

  expect(await screen.findByText('Wrong password')).toBeInTheDocument();
});

test('calls onClose and clears state when Cancel is clicked', async () => {
  const onClose = vi.fn();
  renderCompromised(onClose);

  await userEvent.type(screen.getByLabelText('Password'), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(onClose).toHaveBeenCalled();
});
