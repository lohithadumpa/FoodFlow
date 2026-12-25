export default function EmptyState({ icon = '🍽️', title, message, action }) {
  return (
    <div className="state-box empty-state">
      <div className="state-icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action && <div className="state-action">{action}</div>}
    </div>
  );
}
