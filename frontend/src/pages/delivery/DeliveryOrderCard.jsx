import StatusBadge from '../../components/StatusBadge';
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  paymentStatusMeta,
} from '../../utils/format';

/**
 * Compact delivery job card showing the pickup → drop journey, payment info
 * and any action buttons passed as children.
 */
export default function DeliveryOrderCard({ order, children }) {
  const meta = orderStatusMeta(order.status);
  const payMeta = paymentStatusMeta(order.paymentStatus);
  const cod = order.paymentMethod === 'COD';

  let paymentText;
  if (cod) {
    paymentText =
      order.paymentStatus === 'PAID'
        ? `Cash collected: ${formatCurrency(order.totalAmount)}`
        : `Collect cash on delivery: ${formatCurrency(order.totalAmount)}`;
  } else {
    paymentText = 'Online payment pending — gateway not connected yet, so no cash is due';
  }

  return (
    <article className="delivery-card card">
      <div className="delivery-card-head">
        <div className="delivery-card-title">
          <span className="order-id">Delivery #{order.id}</span>
          <span className="muted-text">· {formatDateTime(order.orderDate)}</span>
        </div>
        <div className="order-card-badges">
          <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
          <StatusBadge tone={payMeta.tone}>{payMeta.label}</StatusBadge>
        </div>
      </div>

      <div className="delivery-route">
        <div className="route-point">
          <span className="route-dot pickup" aria-hidden="true">
            🏪
          </span>
          <div>
            <span className="route-label">Pickup from</span>
            <strong>{order.restaurantName}</strong>
          </div>
        </div>
        <div className="route-line" aria-hidden="true" />
        <div className="route-point">
          <span className="route-dot drop" aria-hidden="true">
            📍
          </span>
          <div>
            <span className="route-label">Deliver to {order.contactName}</span>
            <strong>{order.deliveryAddress}</strong>
            <a className="route-phone" href={`tel:${order.contactPhone}`}>
              📞 {order.contactPhone}
            </a>
          </div>
        </div>
      </div>

      <div className="delivery-card-meta">
        <span className="delivery-items">
          🍱 {order.items.map((item) => `${item.quantity}× ${item.foodName}`).join(', ')}
        </span>
        <span className={cod && order.paymentStatus !== 'PAID' ? 'delivery-cod' : 'delivery-pay'}>
          {paymentText}
        </span>
      </div>

      {children && <div className="delivery-card-actions">{children}</div>}
    </article>
  );
}
