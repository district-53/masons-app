import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import Button from './Button.jsx';

test('renders button with defaults and handles click', async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Save</Button>);

  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toHaveAttribute('type', 'button');
  expect(button).toHaveClass('ui-btn', 'ui-btn--primary', 'ui-btn--md');

  await userEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('applies custom variant, size, type, and className', () => {
  render(
    <Button variant="secondary" size="sm" type="submit" className="custom">
      Submit
    </Button>
  );

  const button = screen.getByRole('button', { name: 'Submit' });
  expect(button).toHaveAttribute('type', 'submit');
  expect(button).toHaveClass('ui-btn--secondary', 'ui-btn--sm', 'custom');
});
