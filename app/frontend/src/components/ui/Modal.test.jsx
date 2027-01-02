import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import Modal from './Modal.jsx';

test('does not render when closed', () => {
  render(<Modal isOpen={false} title="Hidden" onClose={vi.fn()}>Body</Modal>);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('renders dialog with title, body, and footer', () => {
  render(
    <Modal isOpen={true} title="Confirm" footer={<button type="button">OK</button>} onClose={vi.fn()}>
      <p>Are you sure?</p>
    </Modal>
  );

  expect(screen.getByRole('dialog', { name: 'Confirm' })).toBeInTheDocument();
  expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'OK' })).toBeInTheDocument();
});

test('calls onClose on close button, Escape key, and backdrop click', async () => {
  const onClose = vi.fn();
  render(<Modal isOpen={true} title="Closable" onClose={onClose}>Body</Modal>);

  await userEvent.click(screen.getByRole('button', { name: 'Close modal' }));
  expect(onClose).toHaveBeenCalledTimes(1);

  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);

  await userEvent.click(screen.getByRole('presentation'));
  expect(onClose).toHaveBeenCalledTimes(3);
});
