import { render, screen } from '@testing-library/react';
import Card from './Card.jsx';

test('renders card with title, code, and children', () => {
  render(
    <Card title="Profile" code="01" interactive>
      <p>Card content</p>
    </Card>
  );

  expect(screen.getByText('Profile')).toBeInTheDocument();
  expect(screen.getByText('01')).toBeInTheDocument();
  expect(screen.getByText('Card content')).toBeInTheDocument();
});

test('renders unmarked card without header', () => {
  const { container } = render(
    <Card marked={false}>
      <p>Body only</p>
    </Card>
  );

  expect(container.querySelector('.ui-card__header')).not.toBeInTheDocument();
  expect(container.firstChild).not.toHaveClass('ui-card--marked');
});
