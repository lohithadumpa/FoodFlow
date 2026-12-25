export default function Logo({ light = false, compact = false }) {
  return (
    <span className={`logo${light ? ' logo-light' : ''}`}>
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="22" height="22" fill="none">
          <path d="M4.5 14.5h23a11.5 11.5 0 0 1-23 0Z" fill="currentColor" />
          <path d="M9 27h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M13 10.5c0-2 1.6-2.6 1.6-4.5M18.2 10.5c0-2 1.6-2.6 1.6-4.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="logo-text">
          Food<span>Flow</span>
        </span>
      )}
    </span>
  );
}
