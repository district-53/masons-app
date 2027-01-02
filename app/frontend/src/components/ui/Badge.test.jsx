import { render, screen } from '@testing-library/react';
import Badge from './Badge.jsx';

test('renders badge with default variant', () => {
  render(<Badge>Active</Badge>);

  expect(screen.getByText('Active')).toHaveClass('ui-badge', 'ui-badge--neutral');
});

test('renders badge with custom variant, className, and dot', () => {
  const { container } = render(
    <Badge variant="success" dot className="extra">
      Online
    </Badge>
  );

  expect(screen.getByText('Online')).toHaveClass('ui-badge--success', 'extra');
  expect(container.querySelector('.ui-badge__dot')).toBeInTheDocument();
});
