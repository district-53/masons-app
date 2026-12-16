import React from 'react';
import './Input.css';

function Input({
  label,
  hint,
  error,
  mono = false,
  id,
  className = '',
  ...props
}) {
  const inputClasses = [
    'ui-field__input',
    mono ? 'ui-field__input--mono' : '',
    error ? 'ui-field__input--error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="ui-field">
      {label && (
        <label className="ui-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <input id={id} className={inputClasses} {...props} />
      {error ? (
        <span className="ui-field__error">{error}</span>
      ) : hint ? (
        <span className="ui-field__hint">{hint}</span>
      ) : null}
    </div>
  );
}

export default Input;
