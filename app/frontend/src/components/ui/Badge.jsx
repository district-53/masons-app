import React from 'react';
import './Badge.css';

function Badge({ children, variant = 'neutral', dot = false, className = '' }) {
  return (
    <span className={`ui-badge ui-badge--${variant} ${className}`.trim()}>
      {dot && <span className="ui-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export default Badge;
