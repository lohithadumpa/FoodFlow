import { useEffect } from 'react';

export default function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  size = 'md',
  labelledBy,
  hideClose = false,
}) {
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape' && onClose) onClose();
    }
    document.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  function handleBackdrop(event) {
    if (event.target === event.currentTarget && onClose) onClose();
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={handleBackdrop}>
      <div
        className={`modal modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy || (title ? 'modal-title' : undefined)}
      >
        <div className="modal-header">
          <div className="modal-heading">
            <h2 id="modal-title">{title}</h2>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          {!hideClose && (
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog">
              ×
            </button>
          )}
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
