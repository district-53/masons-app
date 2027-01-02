import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import Checkbox from './Checkbox.jsx';

test('renders switch with label and calls onChange', async () => {
  const onChange = vi.fn();
  render(<Checkbox id="news" label="Receive emails" checked={false} onChange={onChange} />);

  const toggle = screen.getByRole('switch', { name: 'Receive emails' });
  expect(toggle).not.toBeChecked();

  await userEvent.click(toggle);
  expect(onChange).toHaveBeenCalledTimes(1);
});

test('renders disabled switch', () => {
  render(<Checkbox label="Locked" disabled />);

  expect(screen.getByRole('switch', { name: 'Locked' })).toBeDisabled();
});
