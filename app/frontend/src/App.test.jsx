import { render, screen } from '@testing-library/react';
import App from './App';

test('renders navbar with Home and Profile links', () => {
  render(<App />);
  expect(screen.getByText(/masons-noname/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^home$/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /profile/i })).toBeInTheDocument();
});
