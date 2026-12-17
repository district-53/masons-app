import React, { useId } from 'react';
import './Checkbox.css';

function Checkbox({ checked = false, onChange, label, disabled = false, id }) {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
        <label
            htmlFor={inputId}
            className={`toggle-switch ${disabled ? 'toggle-switch--disabled' : ''}`}
        >
            <input
                id={inputId}
                type="checkbox"
                role="switch"
                className="toggle-switch-input"
                checked={checked}
                onChange={onChange}
                disabled={disabled}
            />
            <span className="toggle-switch-track" aria-hidden="true">
                <span className="toggle-switch-thumb" />
            </span>
            {label && <span className="toggle-switch-label">{label}</span>}
        </label>
    );
}

export default Checkbox;
