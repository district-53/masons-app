import React, { useEffect, useId } from 'react';
import './Modal.css';

function Modal({
    isOpen,
    onClose,
    title,
    children,
    footer,
    size = 'md',
    closeOnBackdrop = true,
}) {
    const titleId = useId();

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const handleBackdropClick = (event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) {
            onClose?.();
        }
    };

    return (
        <div
            className="modal-backdrop"
            onClick={handleBackdropClick}
            role="presentation"
        >
            <div
                className={`modal-dialog modal-dialog--${size}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
            >
                <header className="modal-header">
                    {title && (
                        <h2 id={titleId} className="modal-title">
                            {title}
                        </h2>
                    )}
                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        aria-label="Close modal"
                    >
                        ×
                    </button>
                </header>

                <div className="modal-body">{children}</div>

                {footer && <footer className="modal-footer">{footer}</footer>}
            </div>
        </div>
    );
}

export default Modal;
