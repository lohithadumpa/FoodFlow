import { useState } from 'react';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import { useFetch } from '../../hooks/useFetch';
import { ownerApi } from '../../services/api';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDayLabel,
  formatMonthLabel,
  formatShortDate,
} from '../../utils/format';

const PERIODS = [
  {
    key: 'daily',
    label: 'Daily',
    hint: 'Last 7 days',
    labelFn: formatDayLabel,
  },
  {
    key: 'weekly',
    label: 'Weekly',
    hint: 'Last 4 weeks · week starting',
    labelFn: (value) => `Week of ${formatShortDate(value)}`,
  },
  {
    key: 'monthly',
    label: 'Monthly',
    hint: 'Last 6 months',
    labelFn: formatMonthLabel,
  },
];

export default function OwnerReports() {
  const { data, loading, error, reload } = useFetch(() => ownerApi.reports(), []);
  const [period, setPeriod] = useState('daily');

  if (loading && !data) {
    return <PageLoader label="Crunching your sales reports…" />;
  }

  if (error) {
    return <ErrorState title="We couldn't load your reports" message={error} onRetry={reload} />;
  }

  if (!data) return null;

  const active = PERIODS.find((p) => p.key === period) || PERIODS[0];
  const points = data[period] || [];
  const maxRevenue = points.reduce((max, point) => Math.max(max, Number(point.revenue || 0)), 0);
  const topItems = data.topItems || [];
  const topSeller = topItems[0];

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Sales insights</span>
          <h2 className="dash-page-title">Reports</h2>
          <p className="page-subtitle">
            Daily, weekly and monthly performance for your kitchen, calculated from delivered
            orders.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="stat-grid stat-grid-3">
        <div className="stat-card stat-card-featured">
          <span className="stat-icon" aria-hidden="true">
            💰
          </span>
          <span className="stat-label">Total revenue</span>
          <strong className="stat-value">{formatCurrency(data.totalRevenue)}</strong>
          <span className="stat-hint">Delivered orders only</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            📦
          </span>
          <span className="stat-label">Delivered orders</span>
          <strong className="stat-value">{data.totalOrders}</strong>
          <span className="stat-hint">Completed all time</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            🏆
          </span>
          <span className="stat-label">Top selling dish</span>
          <strong className="stat-value stat-value-sm">{topSeller ? topSeller.foodName : 'No sales yet'}</strong>
          <span className="stat-hint">
            {topSeller
              ? `${topSeller.quantitySold} sold · ${formatCurrency(topSeller.revenue)}`
              : 'Appears after your first delivered order'}
          </span>
        </div>
      </div>

      <div className="reports-grid">
        <section className="card card-pad">
          <div className="section-head section-head-sm">
            <div>
              <h3 className="h3">Sales over time</h3>
              <p className="muted-text">{active.hint}</p>
            </div>
          </div>

          <div className="tabs tabs-compact" role="tablist" aria-label="Report period">
            {PERIODS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={period === item.key}
                className={`tab${period === item.key ? ' active' : ''}`}
                onClick={() => setPeriod(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {points.length === 0 ? (
            <EmptyState
              icon="📈"
              title="No data for this period"
              message="Once orders are delivered, their revenue will show up here."
            />
          ) : (
            <>
              <div className="report-bars" role="table" aria-label={`${active.label} revenue`}>
                {points.map((point) => {
                  const revenue = Number(point.revenue || 0);
                  const width = maxRevenue > 0 ? Math.max(3, Math.round((revenue / maxRevenue) * 100)) : 0;
                  return (
                    <div key={point.date} className="report-bar-row" role="row">
                      <span className="report-bar-label" role="rowheader">
                        {active.labelFn(point.date)}
                      </span>
                      <div className="report-bar-track" role="cell" aria-hidden="true">
                        <div className="report-bar-fill" style={{ width: `${width}%` }} />
                      </div>
                      <span className="report-bar-value" role="cell">
                        {formatCurrency(revenue)}
                      </span>
                      <span className="report-bar-orders" role="cell">
                        {point.orders} {point.orders === 1 ? 'order' : 'orders'}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="report-note">
                <span aria-hidden="true">ℹ️</span> Peak period in view:{' '}
                <strong>{formatCompactCurrency(maxRevenue)}</strong>. Revenue counts the full order
                total (food, delivery fee and tax) of delivered orders.
              </p>
            </>
          )}
        </section>

        <section className="card card-pad">
          <div className="section-head section-head-sm">
            <div>
              <h3 className="h3">Top selling items</h3>
              <p className="muted-text">Best performers across all delivered orders.</p>
            </div>
          </div>

          {topItems.length === 0 ? (
            <EmptyState
              icon="🍽️"
              title="No item sales yet"
              message="Your best-selling dishes will be ranked here after your first delivered order."
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Dish</th>
                    <th className="num">Qty sold</th>
                    <th className="num">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topItems.map((item, index) => (
                    <tr key={item.foodName}>
                      <td>
                        <span className={`rank-chip${index === 0 ? ' rank-chip-top' : ''}`}>
                          {index + 1}
                        </span>
                      </td>
                      <td>{item.foodName}</td>
                      <td className="num">{item.quantitySold}</td>
                      <td className="num">{formatCurrency(item.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
