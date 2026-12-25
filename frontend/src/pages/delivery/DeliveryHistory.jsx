import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import DeliveryOrderCard from './DeliveryOrderCard';
import { useFetch } from '../../hooks/useFetch';
import { deliveryApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';

export default function DeliveryHistory() {
  const { data, loading, error, reload } = useFetch(() => deliveryApi.dashboard(), []);

  if (loading && !data) {
    return <PageLoader label="Loading your delivery history…" />;
  }

  if (error) {
    return <ErrorState title="Couldn't load your history" message={error} onRetry={reload} />;
  }

  if (!data) return null;

  const history = data.history || [];
  const completed = history.filter((order) => order.status === 'DELIVERED');

  const stats = [
    {
      label: 'Total earnings',
      value: formatCurrency(data.earnings),
      hint: 'From completed deliveries',
      icon: '💰',
      featured: true,
    },
    {
      label: 'Per delivery',
      value: formatCurrency(data.earningPerDelivery),
      hint: 'Fixed rate per delivered order',
      icon: '🏷️',
    },
    {
      label: 'Completed deliveries',
      value: data.completedCount,
      hint: 'All time',
      icon: '✅',
    },
  ];

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Your work</span>
          <h2 className="dash-page-title">History &amp; Earnings</h2>
          <p className="page-subtitle">
            Every order you&apos;ve delivered, with the earnings breakdown behind your total.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="stat-grid stat-grid-3">
        {stats.map((stat) => (
          <div key={stat.label} className={`stat-card${stat.featured ? ' stat-card-featured' : ''}`}>
            <span className="stat-icon" aria-hidden="true">
              {stat.icon}
            </span>
            <span className="stat-label">{stat.label}</span>
            <strong className="stat-value">{stat.value}</strong>
            <span className="stat-hint">{stat.hint}</span>
          </div>
        ))}
      </div>

      <div className="report-note report-note-card">
        <span aria-hidden="true">ℹ️</span> Earnings are calculated as{' '}
        <strong>
          {formatCurrency(data.earningPerDelivery)} × {data.completedCount} completed{' '}
          {data.completedCount === 1 ? 'delivery' : 'deliveries'} = {formatCurrency(data.earnings)}
        </strong>
        . Only orders you mark as delivered count toward your earnings.
      </div>

      {history.length === 0 ? (
        <EmptyState
          icon="🧾"
          title="No completed deliveries yet"
          message="Once you accept and deliver your first order, it will be listed here along with your earnings."
        />
      ) : (
        <div className="delivery-list">
          {completed.map((order) => (
            <DeliveryOrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
