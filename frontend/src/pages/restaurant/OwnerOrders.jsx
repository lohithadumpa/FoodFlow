import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import ReasonModal from '../../components/ReasonModal';
import OrderDetails from '../../components/OrderDetails';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { ownerApi } from '../../services/api';
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  paymentMethodLabel,
  paymentStatusMeta,
} from '../../utils/format';

const TABS = [
  { key: '', label: 'All orders' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'READY_FOR_PICKUP', label: 'Ready for pickup' },
  { key: 'ASSIGNED_TO_DELIVERY', label: 'Rider assigned' },
  { key: 'PICKED_UP', label: 'Picked up' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

function OwnerOrderModal({ orderId, onClose }) {
  const { data: order, loading, error, reload } = useFetch(() => ownerApi.order(orderId), [orderId]);

  return (
    <Modal
      title={`Order #${orderId}`}
      subtitle="Full order, delivery and status history"
      onClose={onClose}
      size="lg"
    >
      {loading && !order ? (
        <PageLoader label="Loading order details…" compact />
      ) : error ? (
        <ErrorState title="Couldn't load this order" message={error} onRetry={reload} />
      ) : order ? (
        <OrderDetails order={order} />
      ) : null}
    </Modal>
  );
}

export default function OwnerOrders() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const focus = searchParams.get('focus');

  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch(
    () => ownerApi.orders(status || undefined),
    [status],
  );
  const orders = useMemo(() => data || [], [data]);

  const [actingId, setActingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [viewOrderId, setViewOrderId] = useState(null);

  const activeViewId = viewOrderId ?? (focus ? Number(focus) : null);

  function closeDetails() {
    setViewOrderId(null);
    if (searchParams.has('focus')) {
      const next = new URLSearchParams(searchParams);
      next.delete('focus');
      setSearchParams(next, { replace: true });
    }
  }

  async function handleAccept(order) {
    setActingId(order.id);
    try {
      await ownerApi.acceptOrder(order.id);
      toast.success(`Order #${order.id} accepted. Start preparing when you're ready.`);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not accept this order.');
    } finally {
      setActingId(null);
    }
  }

  async function handleStatus(order, target) {
    setActingId(order.id);
    try {
      await ownerApi.updateOrderStatus(order.id, { status: target });
      toast.success(
        target === 'PREPARING'
          ? `Order #${order.id} moved to Preparing.`
          : `Order #${order.id} is now Ready for pickup.`,
      );
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not update this order.');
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
    } catch (err) {
      toast.error(err.message || 'Could not reject this order.');
    } finally {
      setRejecting(false);
    }
  }

  const activeTab = TABS.find((tab) => tab.key === status);

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Order management</span>
          <h2 className="dash-page-title">Orders</h2>
          <p className="page-subtitle">
            Accept new orders, move them through preparation and hand them over to riders.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Filter orders by status">
        {TABS.map((tab) => (
          <button
            key={tab.key || 'ALL'}
            type="button"
            role="tab"
            aria-selected={status === tab.key}
            className={`tab${status === tab.key ? ' active' : ''}`}
            onClick={() => setStatus(tab.key)}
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
          title={status ? `No ${activeTab?.label.toLowerCase()} orders` : 'No orders yet'}
          message={
            status
              ? 'Try another status tab to see the rest of your orders.'
              : 'When customers order from your restaurant, their orders will appear here.'
          }
          action={
            status ? (
              <button type="button" className="btn btn-outline" onClick={() => setStatus('')}>
                Show all orders
              </button>
            ) : (
              <Link to="/restaurant/menu" className="btn btn-primary">
                Make sure your menu looks great
              </Link>
            )
          }
        />
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const meta = orderStatusMeta(order.status);
            const payMeta = paymentStatusMeta(order.paymentStatus);
            const busy = actingId === order.id;
            const activeDelivery = ['ASSIGNED_TO_DELIVERY', 'PICKED_UP', 'OUT_FOR_DELIVERY'].includes(
              order.status,
            );

            return (
              <article key={order.id} className="order-card card">
                <div className="order-card-top">
                  <div className="order-card-rest">
                    <div className="order-rest-avatar" aria-hidden="true">
                      {order.customerName.charAt(0)}
                    </div>
                    <div>
                      <h3>
                        Order #{order.id}{' '}
                        <span className="order-customer-name">· {order.customerName}</span>
                      </h3>
                      <p>
                        {formatDateTime(order.orderDate)} · {order.items.length}{' '}
                        {order.items.length === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </div>
                  <div className="order-card-badges">
                    <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    <StatusBadge tone={payMeta.tone}>{payMeta.label}</StatusBadge>
                  </div>
                </div>

                <div className="owner-order-body">
                  <div className="owner-order-items">
                    {order.items.map((item) => (
                      <div key={item.foodItemId} className="owner-order-line">
                        <span>
                          <strong>{item.quantity}×</strong> {item.foodName}
                        </span>
                        <span>{formatCurrency(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="owner-order-side">
                    <span className="info-label">Deliver to</span>
                    <p>{order.deliveryAddress}</p>
                    <span className="muted-text">
                      {order.contactName} · {order.contactPhone}
                    </span>
                  </div>
                </div>

                {order.status === 'REJECTED' && (
                  <p className="order-reason">
                    Rejected: {order.rejectionReason || 'No reason provided.'}
                  </p>
                )}
                {order.status === 'CANCELLED' && (
                  <p className="order-reason">
                    Cancelled by customer: {order.cancellationReason || 'No reason provided.'}
                  </p>
                )}

                <div className="order-card-bottom">
                  <div className="order-card-total">
                    <span>Total · {paymentMethodLabel(order.paymentMethod)}</span>
                    <strong>{formatCurrency(order.totalAmount)}</strong>
                  </div>
                  <div className="order-card-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setViewOrderId(order.id)}
                    >
                      View details
                    </button>

                    {order.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setRejectTarget(order)}
                          disabled={busy}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAccept(order)}
                          disabled={busy}
                        >
                          {busy ? 'Working…' : 'Accept order'}
                        </button>
                      </>
                    )}

                    {order.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleStatus(order, 'PREPARING')}
                        disabled={busy}
                      >
                        {busy ? 'Working…' : 'Start preparing'}
                      </button>
                    )}

                    {order.status === 'PREPARING' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleStatus(order, 'READY_FOR_PICKUP')}
                        disabled={busy}
                      >
                        {busy ? 'Working…' : 'Mark ready for pickup'}
                      </button>
                    )}
                  </div>
                </div>

                {order.status === 'READY_FOR_PICKUP' && (
                  <p className="order-wait-note">
                    ✅ Packed and ready — waiting for a delivery partner to accept it or for an admin
                    to assign one.
                  </p>
                )}
                {activeDelivery && order.deliveryPartnerName && (
                  <p className="order-wait-note">
                    🛵 Delivery partner {order.deliveryPartnerName} is handling this order.
                  </p>
                )}
                {['CONFIRMED', 'PREPARING'].includes(order.status) && order.deliveryPartnerName && (
                  <p className="order-wait-note">
                    🛵 Ridden by {order.deliveryPartnerName} — hand it over once packed and picked up.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {activeViewId !== null && !Number.isNaN(activeViewId) && (
        <OwnerOrderModal orderId={activeViewId} onClose={closeDetails} />
      )}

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
