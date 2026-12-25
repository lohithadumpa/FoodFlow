import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import SmartImage from '../../components/SmartImage';
import ReasonModal from '../../components/ReasonModal';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { ownerApi } from '../../services/api';
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  paymentMethodLabel,
  restaurantStatusMeta,
} from '../../utils/format';

export default function OwnerDashboard() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => ownerApi.dashboard(), []);
  const pendingState = useFetch(() => ownerApi.orders('PENDING'), []);

  const [actingId, setActingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejecting, setRejecting] = useState(false);

  async function handleAccept(order) {
    setActingId(order.id);
    try {
      await ownerApi.acceptOrder(order.id);
      toast.success(`Order #${order.id} accepted. Start preparing when you're ready.`);
      reload();
      pendingState.reload();
    } catch (err) {
      toast.error(err.message || 'Could not accept this order.');
    } finally {
      setActingId(null);
    }
  }

  async function handleReject(reason) {
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await ownerApi.rejectOrder(rejectTarget.id, reason);
      toast.success(`Order #${rejectTarget.id} rejected.`);
      setRejectTarget(null);
      reload();
      pendingState.reload();
    } catch (err) {
      toast.error(err.message || 'Could not reject this order.');
    } finally {
      setRejecting(false);
    }
  }

  if (loading && !data) {
    return <PageLoader label="Loading your dashboard…" />;
  }

  if (error) {
    return (
      <ErrorState title="We couldn't load your dashboard" message={error} onRetry={reload} />
    );
  }

  if (!data) return null;

  const restaurant = data.restaurant;
  const statusMeta = restaurantStatusMeta(restaurant.status);
  const pendingOrders = pendingState.data || [];
  const recentOrders = data.recentOrders || [];

  const stats = [
    {
      label: 'Total revenue',
      value: formatCurrency(data.totalRevenue),
      hint: 'From delivered orders',
      icon: '💰',
      featured: true,
    },
    { label: 'Total orders', value: data.totalOrders, hint: 'All time', icon: '🧾' },
    {
      label: 'Pending orders',
      value: data.pendingOrders,
      hint: 'Waiting for your response',
      icon: '⏳',
    },
    { label: 'Preparing now', value: data.preparingOrders, hint: 'In the kitchen', icon: '👨‍🍳' },
    { label: 'Completed', value: data.completedOrders, hint: 'Delivered to customers', icon: '✅' },
    {
      label: 'Cancelled / Rejected',
      value: data.cancelledOrders,
      hint: 'Not delivered',
      icon: '🚫',
    },
    { label: 'Menu items', value: data.menuItemsCount, hint: 'On your menu', icon: '🍽️' },
  ];

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Restaurant dashboard</span>
          <h2 className="dash-page-title">{restaurant.name}</h2>
          <p className="page-subtitle">
            Live overview of your kitchen — every number here comes from your real orders.
          </p>
        </div>
        <div className="page-head-actions">
          <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {restaurant.status === 'PENDING' && (
        <div className="alert alert-warning">
          <strong>Approval pending:</strong> your restaurant is in the admin review queue and won&apos;t
          appear to customers until approved. You can keep adding dishes to your menu in the
          meantime.
        </div>
      )}
      {restaurant.status === 'REJECTED' && (
        <div className="alert alert-danger">
          <strong>Registration rejected:</strong> {restaurant.rejectionReason || 'No reason provided.'}{' '}
          Contact support@foodflow.com if you believe this was a mistake.
        </div>
      )}
      {restaurant.status === 'SUSPENDED' && (
        <div className="alert alert-gray">
          <strong>Restaurant suspended:</strong> your listing is hidden from customers. Contact
          support@foodflow.com to resolve this.
        </div>
      )}
      {restaurant.status === 'APPROVED' && (
        <div className="alert alert-success">
          <strong>You&apos;re live!</strong> Customers can find {restaurant.name} and place orders
          right now.
        </div>
      )}

      <div className="stat-grid">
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

      <div className="dash-columns">
        <section className="card card-pad">
          <div className="section-head section-head-sm">
            <div>
              <h3 className="h3">Incoming orders</h3>
              <p className="muted-text">Pending orders waiting for you to accept or reject.</p>
            </div>
            <Link to="/restaurant/orders" className="btn btn-ghost btn-sm">
              All orders →
            </Link>
          </div>

          {pendingState.loading && !pendingState.data ? (
            <PageLoader label="Checking pending orders…" compact />
          ) : pendingState.error ? (
            <ErrorState
              title="Couldn't load pending orders"
              message={pendingState.error}
              onRetry={pendingState.reload}
            />
          ) : pendingOrders.length === 0 ? (
            <EmptyState
              icon="✅"
              title="No pending orders"
              message="New orders will appear here the moment a customer checks out."
            />
          ) : (
            <div className="incoming-list">
              {pendingOrders.map((order) => {
                const busy = actingId === order.id;
                return (
                  <div key={order.id} className="incoming-item">
                    <div className="incoming-info">
                      <div className="incoming-top">
                        <strong>Order #{order.id}</strong>
                        <span className="badge badge-amber">Pending</span>
                      </div>
                      <span>
                        {order.contactName} · {formatDateTime(order.orderDate)}
                      </span>
                      <span className="incoming-items">
                        {order.items.map((item) => `${item.quantity}× ${item.foodName}`).join(', ')}
                      </span>
                      <span className="incoming-total">
                        {formatCurrency(order.totalAmount)} · {paymentMethodLabel(order.paymentMethod)}
                      </span>
                    </div>
                    <div className="incoming-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAccept(order)}
                        disabled={busy}
                      >
                        {busy ? 'Working…' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setRejectTarget(order)}
                        disabled={busy}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside className="snapshot-card card">
          <SmartImage src={restaurant.imageUrl} alt={restaurant.name} className="snapshot-img" />
          <div className="snapshot-body">
            <div className="snapshot-top">
              <h3>{restaurant.name}</h3>
              <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
            </div>
            <p className="muted-text">
              {restaurant.cuisine || 'Multi-cuisine'}
              {restaurant.category ? ` · ${restaurant.category}` : ''}
            </p>
            <p className="snapshot-address">
              📍 {restaurant.address}
              {restaurant.city ? `, ${restaurant.city}` : ''}
            </p>
            <div className="restaurant-meta">
              <span className="meta-pill">⏱ {restaurant.deliveryTimeMinutes} min</span>
              <span className="meta-pill">🛵 {formatCurrency(restaurant.deliveryFee)} delivery</span>
              <span className="meta-pill">
                ★ {restaurant.avgRating != null ? Number(restaurant.avgRating).toFixed(1) : 'New'}
              </span>
            </div>
            <div className="snapshot-actions">
              <Link to="/restaurant/menu" className="btn btn-primary btn-sm">
                Manage menu
              </Link>
              <Link to="/restaurant/profile" className="btn btn-outline btn-sm">
                Edit profile
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <section className="card card-pad">
        <div className="section-head section-head-sm">
          <div>
            <h3 className="h3">Recent orders</h3>
            <p className="muted-text">Your last 10 orders across every status.</p>
          </div>
          <Link to="/restaurant/orders" className="btn btn-ghost btn-sm">
            All orders →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="No orders yet"
            message="When customers order from your restaurant, their orders will show up here."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th className="num">Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Placed</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => {
                  const meta = orderStatusMeta(order.status);
                  return (
                    <tr key={order.id}>
                      <td>
                        <strong>#{order.id}</strong>
                      </td>
                      <td>{order.customerName}</td>
                      <td className="cell-clamp">
                        {order.items.map((item) => `${item.quantity}× ${item.foodName}`).join(', ')}
                      </td>
                      <td className="num">{formatCurrency(order.totalAmount)}</td>
                      <td>{paymentMethodLabel(order.paymentMethod)}</td>
                      <td>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </td>
                      <td className="cell-nowrap">{formatDateTime(order.orderDate)}</td>
                      <td>
                        <Link
                          to={`/restaurant/orders?focus=${order.id}`}
                          className="btn btn-ghost btn-sm"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {rejectTarget && (
        <ReasonModal
          title={`Reject order #${rejectTarget.id}?`}
          subtitle="The customer will see this reason on their order. Reject only if you can't fulfil the order."
          label="Reason for rejecting"
          placeholder="e.g. Out of ingredients, kitchen is closed…"
          confirmLabel="Reject order"
          cancelLabel="Keep order"
          busy={rejecting}
          onConfirm={handleReject}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}
