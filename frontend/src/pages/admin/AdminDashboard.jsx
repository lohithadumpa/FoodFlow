import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import ReasonModal from '../../components/ReasonModal';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  orderStatusMeta,
} from '../../utils/format';

export default function AdminDashboard() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => adminApi.dashboard(), []);
  const [actingId, setActingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejecting, setRejecting] = useState(false);

  async function handleApprove(restaurant) {
    setActingId(restaurant.id);
    try {
      await adminApi.approveRestaurant(restaurant.id);
      toast.success(`${restaurant.name} approved and now live on FoodFlow.`);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not approve this restaurant.');
    } finally {
      setActingId(null);
    }
  }

  async function handleReject(reason) {
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await adminApi.rejectRestaurant(rejectTarget.id, reason);
      toast.success(`${rejectTarget.name} rejected.`);
      setRejectTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not reject this restaurant.');
    } finally {
      setRejecting(false);
    }
  }

  if (loading && !data) {
    return <PageLoader label="Loading the admin overview…" />;
  }

  if (error) {
    return <ErrorState title="We couldn't load the admin dashboard" message={error} onRetry={reload} />;
  }

  if (!data) return null;

  const pending = data.pendingRestaurants || [];
  const recentOrders = data.recentOrders || [];

  const stats = [
    {
      label: 'Platform revenue',
      value: formatCurrency(data.totalRevenue),
      hint: 'Delivered orders only',
      icon: '💰',
      featured: true,
    },
    {
      label: 'Total orders',
      value: data.totalOrders,
      hint: `${data.deliveredOrders} delivered`,
      icon: '🧾',
    },
    {
      label: 'Active orders',
      value: data.activeOrders,
      hint: 'In progress right now',
      icon: '⚡',
    },
    {
      label: 'Pending approvals',
      value: data.pendingRestaurantApprovals,
      hint: 'Restaurants awaiting review',
      icon: '⏳',
    },
    {
      label: 'Total users',
      value: data.totalUsers,
      hint: `${data.totalCustomers} customers`,
      icon: '👥',
    },
    {
      label: 'Restaurants',
      value: data.totalRestaurants,
      hint: 'Registered on FoodFlow',
      icon: '🏪',
    },
    {
      label: 'Delivery partners',
      value: data.totalDeliveryPartners,
      hint: 'Riders on the platform',
      icon: '🛵',
    },
  ];

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Admin overview</span>
          <h2 className="dash-page-title">Platform at a glance</h2>
          <p className="page-subtitle">
            Live numbers from every customer, restaurant, rider and order on FoodFlow.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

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

      <section className="card card-pad">
        <div className="section-head section-head-sm">
          <div>
            <h3 className="h3">Restaurant approvals queue</h3>
            <p className="muted-text">
              New restaurants stay hidden from customers until you approve them.
            </p>
          </div>
          <Link to="/admin/restaurants" className="btn btn-ghost btn-sm">
            All restaurants →
          </Link>
        </div>

        {pending.length === 0 ? (
          <EmptyState
            icon="🎉"
            title="No pending approvals"
            message="Every restaurant registration has been reviewed. New requests will show up here."
          />
        ) : (
          <div className="approval-list">
            {pending.map((restaurant) => {
              const busy = actingId === restaurant.id;
              return (
                <div key={restaurant.id} className="approval-item">
                  <div className="approval-info">
                    <div className="incoming-top">
                      <strong>{restaurant.name}</strong>
                      <span className="badge badge-amber">Pending approval</span>
                    </div>
                    <span>
                      {restaurant.cuisine || 'Multi-cuisine'}
                      {restaurant.category ? ` · ${restaurant.category}` : ''}
                      {restaurant.city ? ` · ${restaurant.city}` : ''}
                    </span>
                    <span>
                      Owner: {restaurant.ownerName} ({restaurant.ownerEmail})
                    </span>
                    <span className="muted-text">
                      {restaurant.address} · {formatCurrency(restaurant.deliveryFee)} delivery ·{' '}
                      {restaurant.deliveryTimeMinutes} min · Registered {formatDate(restaurant.createdAt)}
                    </span>
                  </div>
                  <div className="incoming-actions">
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => setRejectTarget(restaurant)}
                      disabled={busy}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleApprove(restaurant)}
                      disabled={busy}
                    >
                      {busy ? 'Approving…' : 'Approve'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card card-pad">
        <div className="section-head section-head-sm">
          <div>
            <h3 className="h3">Recent orders</h3>
            <p className="muted-text">The latest 10 orders placed across the platform.</p>
          </div>
          <Link to="/admin/orders" className="btn btn-ghost btn-sm">
            All orders →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="No orders yet"
            message="Orders will appear here as soon as customers start checking out."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Restaurant</th>
                  <th>Items</th>
                  <th className="num">Total</th>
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
                      <td>{order.restaurantName}</td>
                      <td className="cell-clamp">
                        {order.items.map((item) => `${item.quantity}× ${item.foodName}`).join(', ')}
                      </td>
                      <td className="num">{formatCurrency(order.totalAmount)}</td>
                      <td>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </td>
                      <td className="cell-nowrap">{formatDateTime(order.orderDate)}</td>
                      <td>
                        <Link to={`/admin/orders?focus=${order.id}`} className="btn btn-ghost btn-sm">
                          View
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
          title={`Reject ${rejectTarget.name}?`}
          subtitle="The owner will see this reason on their dashboard. They won't appear to customers."
          label="Reason for rejection"
          placeholder="e.g. FSSAI licence not provided, address could not be verified…"
          confirmLabel="Reject restaurant"
          cancelLabel="Cancel"
          busy={rejecting}
          onConfirm={handleReject}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}
