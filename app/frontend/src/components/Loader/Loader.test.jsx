import { render, screen } from '@testing-library/react';
import Loader from './Loader.jsx';

test('renders default loading message', () => {
  render(<Loader />);
  expect(screen.getByText('Loading...')).toBeInTheDocument();
});

test('renders custom loading message', () => {
  render(<Loader msg="Fetching cards..." />);
  expect(screen.getByText('Fetching cards...')).toBeInTheDocument();
});
