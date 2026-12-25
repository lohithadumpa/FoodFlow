export default function PageLoader({ label = 'Loading…', compact = false }) {
  return (
    <div
      className={`page-loader${compact ? ' page-loader-compact' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
