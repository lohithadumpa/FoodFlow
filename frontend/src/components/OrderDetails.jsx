import StatusBadge from './StatusBadge';
import OrderTimeline from './OrderTimeline';
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  paymentMethodLabel,
  paymentStatusMeta,
} from '../utils/format';

/**
 * Full read-only detail view of an order, reused in modals and dashboards.
 */
export default function OrderDetails({ order, showTimeline = true }) {
  if (!order) return null;
  const statusMeta = orderStatusMeta(order.status);
  const payMeta = paymentStatusMeta(order.paymentStatus);

  return (
    <div className="order-details">
      <div className="order-details-head">
        <div>
          <div className="order-id-row">
            <span className="order-id">Order #{order.id}</span>
            <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
            <StatusBadge tone={payMeta.tone}>{payMeta.label}</StatusBadge>
          </div>
          <p className="order-placed">Placed on {formatDateTime(order.orderDate)}</p>
        </div>
        <div className="order-total-chip">
          <span>Order total</span>
          <strong>{formatCurrency(order.totalAmount)}</strong>
        </div>
      </div>

      {order.status === 'REJECTED' && (
        <div className="alert alert-danger">
          <strong>Rejected by the restaurant:</strong> {order.rejectionReason || 'No reason provided.'}
        </div>
      )}
      {order.status === 'CANCELLED' && (
        <div className="alert alert-gray">
          <strong>Cancelled:</strong> {order.cancellationReason || 'No reason provided.'}
        </div>
      )}

      <div className="order-info-grid">
        <div className="info-block">
          <span className="info-label">Customer</span>
          <strong>{order.customerName}</strong>
          <span>{order.contactName} · {order.contactPhone}</span>
        </div>
        <div className="info-block">
          <span className="info-label">Restaurant</span>
          <strong>{order.restaurantName}</strong>
          <span>
            {order.deliveryPartnerName
              ? `Delivery partner: ${order.deliveryPartnerName}`
              : 'No delivery partner assigned yet'}
          </span>
        </div>
        <div className="info-block info-block-wide">
          <span className="info-label">Delivery address</span>
          <strong>{order.contactName}</strong>
          <span>{order.deliveryAddress}</span>
        </div>
        <div className="info-block">
          <span className="info-label">Payment</span>
          <strong>{paymentMethodLabel(order.paymentMethod)}</strong>
          <span>
            {order.paymentMethod === 'ONLINE'
              ? 'Online payment gateway is not connected yet — payment stays pending.'
              : order.paymentStatus === 'PAID'
                ? 'Cash collected on delivery.'
                : 'Cash to be collected on delivery.'}
          </span>
        </div>
      </div>

      <div className="order-items">
        <h4 className="mini-heading">Items</h4>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th className="num">Qty</th>
                <th className="num">Unit price</th>
                <th className="num">Line total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.foodItemId}>
                  <td>{item.foodName}</td>
                  <td className="num">{item.quantity}</td>
                  <td className="num">{formatCurrency(item.unitPrice)}</td>
                  <td className="num">{formatCurrency(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="totals-block">
          <div className="totals-row">
            <span>Subtotal</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="totals-row">
            <span>Delivery fee</span>
            <span>{formatCurrency(order.deliveryFee)}</span>
          </div>
          <div className="totals-row">
            <span>Taxes (5%)</span>
            <span>{formatCurrency(order.tax)}</span>
          </div>
          <div className="totals-row totals-row-grand">
            <span>Total</span>
            <span>{formatCurrency(order.totalAmount)}</span>
          </div>
        </div>
      </div>

      {showTimeline && order.timeline?.length > 0 && (
        <div className="order-timeline-block">
          <h4 className="mini-heading">Status history</h4>
          <OrderTimeline entries={order.timeline} />
        </div>
      )}
    </div>
  );
}
