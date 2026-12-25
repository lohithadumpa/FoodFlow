import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageLoader from '../components/PageLoader';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import ReasonModal from '../components/ReasonModal';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { orderApi } from '../services/api';
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  paymentMethodLabel,
} from '../utils/format';

const FILTERS = [
  { key: 'ALL', label: 'All orders' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'CLOSED', label: 'Cancelled / Rejected' },
];

function matchesFilter(order, filter) {
  switch (filter) {
    case 'ACTIVE':
      return !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(order.status);
    case 'PENDING':
      return order.status === 'PENDING';
    case 'DELIVERED':
      return order.status === 'DELIVERED';
    case 'CLOSED':
      return order.status === 'CANCELLED' || order.status === 'REJECTED';
    default:
      return true;
  }
}

export default function MyOrders() {
  const { data, loading, error, reload } = useFetch(() => orderApi.mine(), []);
  const toast = useToast();
  const [filter, setFilter] = useState('ALL');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const orders = useMemo(() => data || [], [data]);
  const visibleOrders = useMemo(
    () => orders.filter((order) => matchesFilter(order, filter)),
    [orders, filter],
  );

  async function handleCancel(reason) {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await orderApi.cancel(cancelTarget.id, reason);
      toast.success(`Order #${cancelTarget.id} has been cancelled.`);
      setCancelTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not cancel this order.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <section className="section section-tight">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="section-eyebrow">Order history</span>
            <h1>My Orders</h1>
            <p className="page-subtitle">
              Track live orders, check past meals and cancel while your order is still pending or
              confirmed.
            </p>
          </div>
          <Link to="/restaurants" className="btn btn-primary">
            Order something new
          </Link>
        </div>

        <div className="tabs" role="tablist" aria-label="Filter orders">
          {FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filter === tab.key}
              className={`tab${filter === tab.key ? ' active' : ''}`}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading && !data ? (
          <PageLoader label="Loading your orders…" />
        ) : error ? (
          <ErrorState title="We couldn't load your orders" message={error} onRetry={reload} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="No orders yet"
            message="When you place your first order, it will show up here with live status updates."
            action={
              <Link to="/restaurants" className="btn btn-primary btn-lg">
                Browse restaurants
              </Link>
            }
          />
        ) : visibleOrders.length === 0 ? (
          <EmptyState
            icon="🔎"
            title={`No ${FILTERS.find((f) => f.key === filter)?.label.toLowerCase()} right now`}
            message="Try another filter to see the rest of your orders."
            action={
              <button type="button" className="btn btn-outline" onClick={() => setFilter('ALL')}>
                Show all orders
              </button>
            }
          />
        ) : (
          <div className="orders-list">
            {visibleOrders.map((order) => {
              const meta = orderStatusMeta(order.status);
              return (
                <article key={order.id} className="order-card card">
                  <div className="order-card-top">
                    <div className="order-card-rest">
                      <div className="order-rest-avatar" aria-hidden="true">
                        {order.restaurantName.charAt(0)}
                      </div>
                      <div>
                        <h2>{order.restaurantName}</h2>
                        <p>
                          Order #{order.id} · {formatDateTime(order.orderDate)}
                        </p>
                      </div>
                    </div>
                    <div className="order-card-badges">
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      <StatusBadge tone="gray">{paymentMethodLabel(order.paymentMethod)}</StatusBadge>
                    </div>
                  </div>

                  <div className="order-card-items">
                    {order.items.map((item) => (
                      <span key={item.foodItemId} className="order-item-chip">
                        {item.quantity}× {item.foodName}
                      </span>
                    ))}
                  </div>

                  {(order.rejectionReason || order.cancellationReason) && (
                    <p className="order-reason">
                      {order.status === 'REJECTED'
                        ? `Rejected by restaurant: ${order.rejectionReason || 'No reason provided.'}`
                        : `Cancellation reason: ${order.cancellationReason || 'No reason provided.'}`}
                    </p>
                  )}

                  <div className="order-card-bottom">
                    <div className="order-card-total">
                      <span>Total</span>
                      <strong>{formatCurrency(order.totalAmount)}</strong>
                    </div>
                    <div className="order-card-actions">
                      {order.canCancel && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setCancelTarget(order)}
                        >
                          Cancel Order
                        </button>
                      )}
                      <Link to={`/track-order/${order.id}`} className="btn btn-primary btn-sm">
                        Track Order →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {cancelTarget && (
        <ReasonModal
          title={`Cancel order #${cancelTarget.id}?`}
          subtitle="You can cancel an order while it is still pending or confirmed. Once the kitchen starts preparing it, cancellation is no longer possible."
          label="Reason for cancelling"
          placeholder="e.g. Ordered by mistake, changed my mind…"
          confirmLabel="Cancel order"
          cancelLabel="Keep order"
          busy={cancelling}
          onConfirm={handleCancel}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </section>
  );
}
