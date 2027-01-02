import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tooltip from './Tooltip.jsx';

test('renders children directly when content is empty', () => {
  render(
    <Tooltip content="">
      <button type="button">Action</button>
    </Tooltip>
  );

  expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});

test('shows and hides tooltip on hover', async () => {
  render(
    <Tooltip content="More info" position="bottom">
      <button type="button">Hover me</button>
    </Tooltip>
  );

  const trigger = screen.getByRole('button', { name: 'Hover me' });
  await userEvent.hover(trigger);

  const tooltip = screen.getByRole('tooltip');
  expect(tooltip).toHaveTextContent('More info');
  expect(tooltip).toHaveClass('ui-tooltip--bottom');

  await userEvent.unhover(trigger);
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});
