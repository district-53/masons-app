import React from 'react';
import './Card.css';

function Card({
  children,
  title,
  code,
  marked = true,
  interactive = false,
  className = '',
  ...props
}) {
  const classes = [
    'ui-card',
    marked ? 'ui-card--marked' : '',
    interactive ? 'ui-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...props}>
      {(title || code) && (
        <div className="ui-card__header">
          {title && <h3 className="ui-card__title">{title}</h3>}
          {code && <span className="ui-card__code">{code}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

export default Card;
