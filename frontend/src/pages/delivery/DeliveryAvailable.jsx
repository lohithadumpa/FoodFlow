import { useEffect, useState } from 'react';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import DeliveryOrderCard from './DeliveryOrderCard';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { deliveryApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';

export default function DeliveryAvailable() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => deliveryApi.dashboard(), []);
  const [acceptingId, setAcceptingId] = useState(null);

  // Refresh the pool periodically while this page is open.
  useEffect(() => {
    const timer = setInterval(() => reload(), 20000);
    return () => clearInterval(timer);
  }, [reload]);

  async function handleAccept(order) {
    setAcceptingId(order.id);
    try {
      await deliveryApi.acceptOrder(order.id);
      toast.success(`Delivery #${order.id} accepted. Head to the restaurant for pickup.`);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not accept this delivery.');
      reload();
    } finally {
      setAcceptingId(null);
    }
  }

  if (loading && !data) {
    return <PageLoader label="Looking for available deliveries…" />;
  }

  if (error) {
    return <ErrorState title="Couldn't load available deliveries" message={error} onRetry={reload} />;
  }

  const available = data?.availableDeliveries || [];

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Delivery pool</span>
          <h2 className="dash-page-title">Available Orders</h2>
          <p className="page-subtitle">
            {available.length === 0
              ? 'No orders are ready for pickup right now.'
              : `${available.length} ${available.length === 1 ? 'order is' : 'orders are'} ready for pickup — accept one to start a delivery.`}
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="alert alert-info">
        <strong>How it works:</strong> an order appears here once the restaurant marks it ready for
        pickup and no rider has taken it yet. First come, first served — you&apos;ll earn{' '}
        {formatCurrency(data?.earningPerDelivery ?? 0)} for every order you deliver. This list
        refreshes automatically every 20 seconds.
      </div>

      {available.length === 0 ? (
        <EmptyState
          icon="📦"
          title="No deliveries available right now"
          message="New orders will show up here as soon as kitchens pack them. Check back in a moment or view your active deliveries."
          action={
            <button type="button" className="btn btn-primary" onClick={reload} disabled={loading}>
              {loading ? 'Checking…' : 'Check again'}
            </button>
          }
        />
      ) : (
        <div className="delivery-list">
          {available.map((order) => {
            const busy = acceptingId === order.id;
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
    </div>
  );
}
