import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Expedition from './Expedition.jsx';

test('renders expedition link and status', () => {
  render(
    <MemoryRouter>
      <ul>
        <Expedition id={42} name="Dark Forest" status="active" />
      </ul>
    </MemoryRouter>
  );

  const link = screen.getByRole('link', { name: 'Dark Forest' });
  expect(link).toHaveAttribute('href', '/expedition/42');
  expect(screen.getByText('active')).toHaveClass('expedition-status--active');
});
