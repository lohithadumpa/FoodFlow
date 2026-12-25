import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import DeliveryOrderCard from './DeliveryOrderCard';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { deliveryApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';

const NEXT_STEP = {
  ASSIGNED_TO_DELIVERY: { target: 'PICKED_UP', label: 'Mark picked up' },
  PICKED_UP: { target: 'OUT_FOR_DELIVERY', label: 'Start delivery' },
  OUT_FOR_DELIVERY: { target: 'DELIVERED', label: 'Mark delivered' },
};

export default function DeliveryDashboard() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => deliveryApi.dashboard(), []);
  const [actingId, setActingId] = useState(null);
  const [deliverTarget, setDeliverTarget] = useState(null);
  const [delivering, setDelivering] = useState(false);

  async function handleAccept(order) {
    setActingId(order.id);
    try {
      await deliveryApi.acceptOrder(order.id);
      toast.success(`Delivery #${order.id} accepted. Head to the restaurant for pickup.`);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not accept this delivery.');
      reload();
    } finally {
      setActingId(null);
    }
  }

  async function handleStep(order, target) {
    if (target === 'DELIVERED') {
      setDeliverTarget(order);
      return;
    }
    setActingId(order.id);
    try {
      await deliveryApi.updateOrderStatus(order.id, { status: target });
      toast.success(
        target === 'PICKED_UP'
          ? `Order #${order.id} picked up. Ride safe to the customer!`
          : `Order #${order.id} is out for delivery.`,
      );
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not update this delivery.');
      reload();
    } finally {
      setActingId(null);
    }
  }

  async function handleDelivered() {
    if (!deliverTarget) return;
    setDelivering(true);
    setActingId(deliverTarget.id);
    try {
      await deliveryApi.updateOrderStatus(deliverTarget.id, { status: 'DELIVERED' });
      toast.success(
        `Order #${deliverTarget.id} delivered. ${formatCurrency(data.earningPerDelivery)} added to your earnings.`,
      );
      setDeliverTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not mark this order as delivered.');
      setDeliverTarget(null);
      reload();
    } finally {
      setDelivering(false);
      setActingId(null);
    }
  }

  if (loading && !data) {
    return <PageLoader label="Loading your delivery dashboard…" />;
  }

  if (error) {
    return <ErrorState title="We couldn't load your dashboard" message={error} onRetry={reload} />;
  }

  if (!data) return null;

  const active = data.activeDeliveries || [];
  const available = data.availableDeliveries || [];

  const stats = [
    {
      label: 'Total earnings',
      value: formatCurrency(data.earnings),
      hint: `${formatCurrency(data.earningPerDelivery)} per delivered order`,
      icon: '💰',
      featured: true,
    },
    {
      label: 'Available now',
      value: data.availableCount,
      hint: 'Orders ready for pickup',
      icon: '📦',
    },
    { label: 'Active deliveries', value: data.activeCount, hint: 'On your route', icon: '🛵' },
    { label: 'Completed', value: data.completedCount, hint: 'Delivered by you', icon: '✅' },
  ];

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Delivery dashboard</span>
          <h2 className="dash-page-title">Your deliveries</h2>
          <p className="page-subtitle">
            Accept nearby orders, update their status on the go and track what you&apos;ve earned.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="stat-grid stat-grid-4">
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

      <section className="dash-section">
        <div className="section-head section-head-sm">
          <div>
            <h3 className="h3">Active deliveries</h3>
            <p className="muted-text">
              Update the status at every step so the customer can follow along.
            </p>
          </div>
        </div>

        {active.length === 0 ? (
          <EmptyState
            icon="🛵"
            title="No active deliveries"
            message="Accept an order from the available pool to start earning."
            action={
              available.length > 0 ? (
                <Link to="/delivery/available" className="btn btn-primary">
                  View available orders
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="delivery-list">
            {active.map((order) => {
              const step = NEXT_STEP[order.status];
              const busy = actingId === order.id;
              return (
                <DeliveryOrderCard key={order.id} order={order}>
                  {order.status === 'OUT_FOR_DELIVERY' && (
                    <span className="delivery-pay-note">
                      {order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID'
                        ? 'Collect cash before handing over the order.'
                        : 'No cash collection needed for this order.'}
                    </span>
                  )}
                  {step && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleStep(order, step.target)}
                      disabled={busy}
                    >
                      {busy ? 'Updating…' : step.label}
                    </button>
                  )}
                </DeliveryOrderCard>
              );
            })}
          </div>
        )}
      </section>

      <section className="dash-section">
        <div className="section-head section-head-sm">
          <div>
            <h3 className="h3">Available for pickup</h3>
            <p className="muted-text">
              Orders restaurants have marked ready. First come, first served.
            </p>
          </div>
          <Link to="/delivery/available" className="btn btn-ghost btn-sm">
            See all available →
          </Link>
        </div>

        {available.length === 0 ? (
          <EmptyState
            icon="🍱"
            title="Nothing available right now"
            message="New ready-for-pickup orders will appear here as soon as kitchens pack them."
          />
        ) : (
          <div className="delivery-list">
            {available.slice(0, 3).map((order) => {
              const busy = actingId === order.id;
              return (
                <DeliveryOrderCard key={order.id} order={order}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleAccept(order)}
                    disabled={busy}
                  >
                    {busy ? 'Accepting…' : 'Accept delivery'}
                  </button>
                </DeliveryOrderCard>
              );
            })}
          </div>
        )}
      </section>

      {deliverTarget && (
        <ConfirmDialog
          title={`Mark order #${deliverTarget.id} as delivered?`}
          message={
            deliverTarget.paymentMethod === 'COD' && deliverTarget.paymentStatus !== 'PAID'
              ? `Collect ${formatCurrency(deliverTarget.totalAmount)} in cash from the customer first. Confirming completes the delivery, marks the payment as paid and adds ${formatCurrency(data.earningPerDelivery)} to your earnings.`
              : `Confirm the customer has received the order. This completes the delivery and adds ${formatCurrency(data.earningPerDelivery)} to your earnings.`
          }
          confirmLabel="Yes, delivered"
          busy={delivering}
          onConfirm={handleDelivered}
          onCancel={() => setDeliverTarget(null)}
        />
      )}
    </div>
  );
}
