export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this right now. Please try again.',
  onRetry,
  retryLabel = 'Try again',
}) {
  return (
    <div className="state-box error-state" role="alert">
      <div className="state-icon state-icon-error" aria-hidden="true">
        !
      </div>
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <div className="state-action">
          <button type="button" className="btn btn-outline" onClick={onRetry}>
            {retryLabel}
          </button>
        </div>
      )}
    </div>
  );
}
