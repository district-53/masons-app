import { render, screen } from '@testing-library/react';
import Alert from './Alert.jsx';

test('renders alert message with type class', () => {
  render(<Alert msg="Something went wrong" type="warning" />);

  const alert = screen.getByRole('alert');
  expect(alert).toHaveTextContent('Something went wrong');
  expect(alert).toHaveClass('alert', 'alert-warning');
});
