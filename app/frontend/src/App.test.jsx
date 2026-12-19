import { render, screen } from '@testing-library/react';
import App from './App';

test('renders navbar with Home and Profile links', () => {
  document.cookie = 'token=test';
  render(<App />);
  expect(screen.getByText('MASONS')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^home$/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /profile/i })).toBeInTheDocument();
});
