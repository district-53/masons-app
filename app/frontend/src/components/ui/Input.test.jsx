import { render, screen } from '@testing-library/react';
import Input from './Input.jsx';

test('renders input with label and hint', () => {
  render(<Input id="email" label="Email" hint="Use your real email" mono />);

  const input = screen.getByLabelText('Email');
  expect(input).toHaveClass('ui-field__input--mono');
  expect(screen.getByText('Use your real email')).toBeInTheDocument();
});

test('shows error instead of hint when error is provided', () => {
  render(<Input id="email" label="Email" hint="Helpful hint" error="Required" />);

  expect(screen.getByLabelText('Email')).toHaveClass('ui-field__input--error');
  expect(screen.getByText('Required')).toBeInTheDocument();
  expect(screen.queryByText('Helpful hint')).not.toBeInTheDocument();
});
