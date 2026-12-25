import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SmartImage from '../components/SmartImage';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageLoader from '../components/PageLoader';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, roleHome } from '../utils/format';

export default function Cart() {
  const { user, initializing } = useAuth();
  const { cart, loading, itemCount, updateQuantity, removeItem, clearCart, refresh } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [busyItem, setBusyItem] = useState(null);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null);

  if (initializing) {
    return (
      <div className="container section">
        <PageLoader label="Loading your cart…" />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            icon="🔐"
            title="Log in to see your cart"
            message="Your cart is saved to your FoodFlow account so it's always waiting for you."
            action={
              <div className="state-actions-row">
                <Link to="/login" state={{ from: '/cart' }} className="btn btn-primary">
                  Log in
                </Link>
                <Link to="/restaurants" className="btn btn-outline">
                  Browse restaurants
                </Link>
              </div>
            }
          />
        </div>
      </section>
    );
  }

  if (user.role !== 'CUSTOMER') {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            icon="🛒"
            title="Carts are for customer accounts"
            message="You are signed in with a partner account. Head to your dashboard to manage your work."
            action={
              <Link to={roleHome(user.role)} className="btn btn-primary">
                Go to my dashboard
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  async function handleUpdate(item, nextQty) {
    if (nextQty < 1 || nextQty > 50) return;
    setBusyItem(item.id);
    try {
      await updateQuantity(item.id, nextQty);
    } catch (err) {
      toast.error(err.message || 'Could not update the quantity.');
    } finally {
      setBusyItem(null);
    }
  }

  async function handleRemove(item) {
    setBusyItem(item.id);
    try {
      await removeItem(item.id);
      toast.success(`${item.name} removed from cart.`);
      setConfirmRemove(null);
    } catch (err) {
      toast.error(err.message || 'Could not remove this item.');
    } finally {
      setBusyItem(null);
    }
  }

  async function handleClear() {
    setBusyAction('clear');
    try {
      await clearCart();
      toast.success('Cart cleared.');
      setConfirmClear(false);
    } catch (err) {
      toast.error(err.message || 'Could not clear your cart.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleRefresh() {
    setBusyAction('refresh');
    setError('');
    try {
      await refresh();
    } catch (err) {
      setError(err.message || 'Could not refresh your cart.');
    } finally {
      setBusyAction('');
    }
  }

  if (loading) {
    return (
      <div className="container section">
        <PageLoader label="Loading your cart…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container section">
        <ErrorState title="We couldn't load your cart" message={error} onRetry={handleRefresh} />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <section className="section">
        <div className="container">
          <div className="page-head-simple">
            <h1>Your Cart</h1>
          </div>
          <EmptyState
            icon="🛒"
            title="Your cart is empty"
            message="Looks like you haven't added anything yet. Explore local kitchens and find something delicious."
            action={
              <Link to="/restaurants" className="btn btn-primary btn-lg">
                Browse restaurants
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  const hasUnavailable = cart.items.some((item) => !item.available);

  return (
    <section className="section section-tight">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="section-eyebrow">Almost there</span>
            <h1>Your Cart</h1>
            <p className="page-subtitle">
              Ordering from <strong>{cart.restaurantName}</strong> — {itemCount}{' '}
              {itemCount === 1 ? 'item' : 'items'} in your cart.
            </p>
          </div>
          <Link to={`/restaurants/${cart.restaurantId}`} className="btn btn-outline">
            ← Add more items
          </Link>
        </div>

        <div className="cart-layout">
          <div className="cart-main">
            <ul className="cart-list">
              {cart.items.map((item) => {
                const busy = busyItem === item.id;
                return (
                  <li
                    key={item.id}
                    className={`cart-item${item.available ? '' : ' cart-item-unavailable'}`}
                  >
                    <SmartImage src={item.imageUrl} alt={item.name} className="cart-item-img" />
                    <div className="cart-item-info">
                      <Link to={`/restaurants/${item.restaurantId}`} className="cart-item-name">
                        {item.name}
                      </Link>
                      <span className="cart-item-unit">{formatCurrency(item.unitPrice)} each</span>
                      {!item.available && (
                        <span className="badge badge-red cart-item-warning">
                          Currently unavailable — remove to continue
                        </span>
                      )}
                    </div>

                    <div className="qty-stepper" role="group" aria-label={`Quantity for ${item.name}`}>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => handleUpdate(item, item.quantity - 1)}
                        disabled={busy || item.quantity <= 1}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        −
                      </button>
                      <span className="qty-value" aria-live="polite">
                        {busy ? '…' : item.quantity}
                      </span>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => handleUpdate(item, item.quantity + 1)}
                        disabled={busy || item.quantity >= 50}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        +
                      </button>
                    </div>

                    <div className="cart-item-total">{formatCurrency(item.lineTotal)}</div>

                    <button
                      type="button"
                      className="cart-item-remove"
                      onClick={() => setConfirmRemove(item)}
                      disabled={busy}
                      aria-label={`Remove ${item.name} from cart`}
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="cart-hint card card-pad">
              <span aria-hidden="true">ℹ️</span>
              <p>
                An order can only contain dishes from one restaurant. Want something from another
                kitchen? Place this order first, then start a fresh cart.
              </p>
            </div>
          </div>

          <aside className="summary-card card" aria-label="Order summary">
            <div className="summary-head">
              <span className="summary-eyebrow">Order summary</span>
              <h2>{cart.restaurantName}</h2>
            </div>
            <div className="summary-lines">
              <div className="summary-line">
                <span>
                  Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                </span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              <div className="summary-line">
                <span>Delivery fee</span>
                <span>{formatCurrency(cart.deliveryFee)}</span>
              </div>
              <div className="summary-line">
                <span>Taxes (5%)</span>
                <span>{formatCurrency(cart.tax)}</span>
              </div>
              <div className="summary-line summary-total">
                <span>Total</span>
                <span>{formatCurrency(cart.total)}</span>
              </div>
            </div>

            {hasUnavailable && (
              <div className="alert alert-warning">
                Some items in your cart are currently unavailable. Remove them to continue to checkout.
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              disabled={hasUnavailable}
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout →
            </button>

            <div className="summary-actions">
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => setConfirmClear(true)}
                 disabled={busyAction === 'clear'}
              >
                {busyAction === 'clear' ? 'Clearing…' : 'Clear cart'}
              </button>
            </div>

            <p className="summary-note">
              <span aria-hidden="true">🔒</span> Pay with Cash on Delivery, or place an online order
              (gateway coming soon).
            </p>
          </aside>
        </div>
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="Clear your cart?"
          message={`This will remove all ${itemCount} ${itemCount === 1 ? 'item' : 'items'} from your cart.`}
          confirmLabel="Clear cart"
          tone="danger"
          busy={busyAction === 'clear'}
          onConfirm={handleClear}
          onCancel={() => setConfirmClear(null)}
        />
      )}

      {confirmRemove && (
        <ConfirmDialog
          title="Remove item?"
          message={`Remove “${confirmRemove.name}” from your cart?`}
          confirmLabel="Remove item"
          tone="danger"
          busy={busyItem === confirmRemove.id}
          onConfirm={() => handleRemove(confirmRemove)}
          onCancel={() => setConfirmRemove(null)}
        />
      )}
    </section>
  );
}
