import { formatDateTime, orderStatusMeta } from '../utils/format';

export default function OrderTimeline({ entries = [] }) {
  if (!entries || entries.length === 0) {
    return <p className="muted-text">No status updates recorded yet.</p>;
  }

  return (
    <ol className="timeline">
      {entries.map((entry, index) => {
        const meta = orderStatusMeta(entry.status);
        const isLatest = index === entries.length - 1;
        return (
          <li
            key={`${entry.status}-${entry.changedAt}-${index}`}
            className={`timeline-item${isLatest ? ' timeline-item-current' : ''}`}
          >
            <span className={`timeline-dot tone-${meta.tone}`} aria-hidden="true" />
            <div className="timeline-content">
              <div className="timeline-head">
                <strong>{meta.label}</strong>
                <time dateTime={entry.changedAt}>{formatDateTime(entry.changedAt)}</time>
              </div>
              {entry.note && <p className="timeline-note">{entry.note}</p>}
              {entry.changedByName && <span className="timeline-by">Updated by {entry.changedByName}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
