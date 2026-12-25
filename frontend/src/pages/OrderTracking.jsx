import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageLoader from '../components/PageLoader';
import ErrorState from '../components/ErrorState';
import OrderDetails from '../components/OrderDetails';
import OrderTimeline from '../components/OrderTimeline';
import { useFetch } from '../hooks/useFetch';
import { orderApi } from '../services/api';
import {
  ORDER_FLOW,
  TERMINAL_ORDER_STATUSES,
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  orderStepHint,
} from '../utils/format';

function statusIcon(status) {
  switch (status) {
    case 'DELIVERED':
      return '✓';
    case 'CANCELLED':
    case 'REJECTED':
      return '✕';
    case 'PREPARING':
      return '👨‍🍳';
    case 'READY_FOR_PICKUP':
      return '🥡';
    case 'ASSIGNED_TO_DELIVERY':
    case 'PICKED_UP':
    case 'OUT_FOR_DELIVERY':
      return '🛵';
    case 'CONFIRMED':
      return '📝';
    default:
      return '⏳';
  }
}

export default function OrderTracking() {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useFetch(() => orderApi.get(id), [id]);

  const isActive = Boolean(order) && !TERMINAL_ORDER_STATUSES.includes(order.status);

  // Poll for fresh status while the order is still in progress.
  useEffect(() => {
    if (!isActive) return undefined;
    const timer = setInterval(reload, 15000);
    return () => clearInterval(timer);
  }, [isActive, reload]);

  if (loading && !order) {
    return (
      <div className="container section">
        <PageLoader label="Loading order tracking…" />
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="container section">
        <ErrorState title="We couldn't load this order" message={error} onRetry={reload} />
        <div className="center-actions">
          <Link to="/my-orders" className="btn btn-outline">
            ← Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const statusMeta = orderStatusMeta(order.status);
  const isCancelled = order.status === 'CANCELLED' || order.status === 'REJECTED';
  const timelineStatuses = (order.timeline || []).map((entry) => entry.status);
  const reachedIndex = ORDER_FLOW.reduce(
    (max, step, index) => (timelineStatuses.includes(step) ? index : max),
    -1,
  );
  const currentFlowIndex = ORDER_FLOW.indexOf(order.status);
  const highestReached = Math.max(reachedIndex, isCancelled ? -1 : currentFlowIndex);

  return (
    <section className="section section-tight tracking-page">
      <div className="container">
        <div className="tracking-head">
          <div>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/my-orders">My Orders</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Order #{order.id}</span>
            </nav>
            <h1>Track your order</h1>
            <p className="tracking-sub">
              <strong>{order.restaurantName}</strong> · Placed on {formatDateTime(order.orderDate)}
            </p>
          </div>
          <div className="tracking-head-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
              {loading ? 'Refreshing…' : '↻ Refresh status'}
            </button>
            {isActive && (
              <span className="live-pill">
                <span className="live-dot" aria-hidden="true" />
                Auto-updating
              </span>
            )}
          </div>
        </div>

        <div className="tracking-status card">
          <div className="tracking-status-main">
            <span className={`tracking-status-icon tone-${statusMeta.tone}`} aria-hidden="true">
              {statusIcon(order.status)}
            </span>
            <div>
              <span className="tracking-status-label">Current status</span>
              <h2>{statusMeta.label}</h2>
              <p>{orderStepHint(order.status)}</p>
            </div>
          </div>
          <div className="tracking-status-side">
            <span>Order total</span>
            <strong>{formatCurrency(order.totalAmount)}</strong>
          </div>
        </div>

        {order.status === 'REJECTED' && (
          <div className="alert alert-danger">
            This order was rejected by the restaurant:{' '}
            <strong>{order.rejectionReason || 'No reason provided.'}</strong> You can place a new order
            anytime.
          </div>
        )}
        {order.status === 'CANCELLED' && (
          <div className="alert alert-gray">
            This order was cancelled: <strong>{order.cancellationReason || 'No reason provided.'}</strong>
          </div>
        )}

        <div className="card card-pad tracker-card">
          <h2 className="h3">Order journey</h2>
          <ol className="tracker" aria-label="Order progress">
            {ORDER_FLOW.map((step, index) => {
              const meta = orderStatusMeta(step);
              const reached = index <= highestReached;
              const isCurrent =
                !isCancelled &&
                ((order.status !== 'DELIVERED' && index === currentFlowIndex) ||
                  (order.status === 'DELIVERED' && index === ORDER_FLOW.length - 1));
              return (
                <li
                  key={step}
                  className={`tracker-step${reached ? ' done' : ''}${isCurrent ? ' current' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span className="tracker-dot" aria-hidden="true">
                    {reached ? '✓' : index + 1}
                  </span>
                  <span className="tracker-label">{meta.label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="tracking-grid">
          <div className="card card-pad">
            <OrderDetails order={order} showTimeline={false} />
          </div>
          <div className="card card-pad">
            <h2 className="h3">Status history</h2>
            <p className="muted-text timeline-intro">
              Every update is logged with the time and who made the change.
            </p>
            <OrderTimeline entries={order.timeline} />
          </div>
        </div>
      </div>
    </section>
  );
}
