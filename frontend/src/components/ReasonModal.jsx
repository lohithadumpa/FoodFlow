import { useState } from 'react';
import Modal from './Modal';

/**
 * Modal asking for a short reason (used for order cancellations, rejections, etc.).
 */
export default function ReasonModal({
  title,
  subtitle,
  label = 'Reason',
  placeholder = 'Tell us why…',
  confirmLabel = 'Submit',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
  children,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const safeClose = busy ? () => {} : onCancel;

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setError('Please enter a reason of at least 3 characters.');
      return;
    }
    setError('');
    onConfirm(trimmed);
  }

  return (
    <Modal
      title={title}
      subtitle={subtitle}
      onClose={safeClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="submit"
            form="reason-modal-form"
            className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            disabled={busy}
          >
            {busy && <span className="spinner spinner-sm spinner-light" aria-hidden="true" />}
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </>
      }
    >
      <form id="reason-modal-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="reason-modal-input">
            {label} <span className="required">*</span>
          </label>
          <textarea
            id="reason-modal-input"
            className={`input${error ? ' input-error' : ''}`}
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (error) setError('');
            }}
            placeholder={placeholder}
            autoFocus
          />
          {error ? (
            <p className="field-error">{error}</p>
          ) : (
            <p className="field-hint">{reason.length}/500 characters</p>
          )}
        </div>
        {children}
      </form>
    </Modal>
  );
}
