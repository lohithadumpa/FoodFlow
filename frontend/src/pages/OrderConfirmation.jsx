import { Link, useParams } from 'react-router-dom';
import PageLoader from '../components/PageLoader';
import ErrorState from '../components/ErrorState';
import StatusBadge from '../components/StatusBadge';
import { useFetch } from '../hooks/useFetch';
import { orderApi } from '../services/api';
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  paymentMethodLabel,
  paymentStatusMeta,
} from '../utils/format';

export default function OrderConfirmation() {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useFetch(() => orderApi.get(id), [id]);

  if (loading && !order) {
    return (
      <div className="container section">
        <PageLoader label="Confirming your order…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container section">
        <ErrorState title="We couldn't load this order" message={error} onRetry={reload} />
        <div className="center-actions">
          <Link to="/my-orders" className="btn btn-outline">
            Go to My Orders
          </Link>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const statusMeta = orderStatusMeta(order.status);
  const payMeta = paymentStatusMeta(order.paymentStatus);
  const firstName = (order.contactName || order.customerName || 'there').split(' ')[0];

  return (
    <section className="section section-tight confirmation-page">
      <div className="container confirmation-wrap">
        <div className="confirmation-hero card">
          <div className="success-mark" aria-hidden="true">
            ✓
          </div>
          <span className="section-eyebrow">Order placed successfully</span>
          <h1>Thank you, {firstName}! Your order is in.</h1>
          <p className="confirmation-lead">
            We&apos;ve sent your order to <strong>{order.restaurantName}</strong>. Follow its progress
            from the kitchen all the way to your doorstep.
          </p>
          <div className="confirmation-badges">
            <span className="order-id">Order #{order.id}</span>
            <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
            <StatusBadge tone={payMeta.tone}>{payMeta.label}</StatusBadge>
          </div>
          <div className="confirmation-actions">
            <Link to={`/track-order/${order.id}`} className="btn btn-primary btn-lg">
              Track Order
            </Link>
            <Link to="/my-orders" className="btn btn-outline btn-lg">
              My Orders
            </Link>
            <Link to="/restaurants" className="btn btn-ghost btn-lg">
              Continue Shopping
            </Link>
          </div>
        </div>

        <div className="confirmation-grid">
          <div className="card card-pad">
            <h2 className="h3">Order summary</h2>
            <ul className="confirm-items">
              {order.items.map((item) => (
                <li key={item.foodItemId}>
                  <span className="confirm-item-qty">{item.quantity}×</span>
                  <span className="confirm-item-name">{item.foodName}</span>
                  <span>{formatCurrency(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <div className="summary-lines">
              <div className="summary-line">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="summary-line">
                <span>Delivery fee</span>
                <span>{formatCurrency(order.deliveryFee)}</span>
              </div>
              <div className="summary-line">
                <span>Taxes (5%)</span>
                <span>{formatCurrency(order.tax)}</span>
              </div>
              <div className="summary-line summary-total">
                <span>Total</span>
                <span>{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="card card-pad">
            <h2 className="h3">Delivery details</h2>
            <dl className="detail-list">
              <div>
                <dt>Delivering to</dt>
                <dd>
                  {order.contactName}
                  <br />
                  {order.deliveryAddress}
                </dd>
              </div>
              <div>
                <dt>Contact number</dt>
                <dd>{order.contactPhone}</dd>
              </div>
              <div>
                <dt>Order placed</dt>
                <dd>{formatDateTime(order.orderDate)}</dd>
              </div>
              <div>
                <dt>Payment</dt>
                <dd>
                  {paymentMethodLabel(order.paymentMethod)}
                  <br />
                  <span className="payment-note">
                    {order.paymentMethod === 'ONLINE'
                      ? 'The online payment gateway is not connected yet — nothing has been charged and the payment stays pending.'
                      : order.paymentStatus === 'PAID'
                        ? 'Cash collected on delivery.'
                        : `Please keep ${formatCurrency(order.totalAmount)} ready in cash when your order arrives.`}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
