import React, { useState } from 'react';
import './Tooltip.css';

function Tooltip({ content, position = 'top', children }) {
    const [visible, setVisible] = useState(false);

    if (!content) {
        return children;
    }

    return (
        <span
            className="ui-tooltip-wrapper"
            onMouseEnter={() => setVisible(true)}
            onMouseLeave={() => setVisible(false)}
            onFocus={() => setVisible(true)}
            onBlur={() => setVisible(false)}
        >
            {children}
            {visible && (
                <span
                    role="tooltip"
                    className={`ui-tooltip ui-tooltip--${position}`}
                >
                    {content}
                </span>
            )}
        </span>
    );
}

export default Tooltip;
