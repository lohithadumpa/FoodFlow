import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageLoader from '../components/PageLoader';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import { addressApi, orderApi } from '../services/api';
import { formatCurrency } from '../utils/format';

const PHONE_RE = /^[0-9+\-\s]{10,15}$/;

function mapServerFieldErrors(fieldErrors) {
  const mapped = {};
  Object.entries(fieldErrors || {}).forEach(([key, message]) => {
    const cleanKey = key.startsWith('newAddress.') ? key.slice('newAddress.'.length) : key;
    mapped[cleanKey] = message;
  });
  return mapped;
}

export default function Checkout() {
  const { user } = useAuth();
  const { cart, loading: cartLoading, refresh } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const addressesState = useFetch(() => addressApi.list(), []);

  const [addressChoice, setAddressChoice] = useState('');
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    address: '',
    city: '',
    pincode: '',
    phone: '',
  });
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [errors, setErrors] = useState({ fieldErrors: {}, form: '' });
  const [busy, setBusy] = useState(false);

  const addresses = addressesState.data || [];
  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0] || null;
  const resolvedChoice = addressChoice || (addresses.length > 0 ? String(defaultAddress.id) : 'new');
  const chosenAddress = addresses.find((a) => String(a.id) === resolvedChoice) || null;
  const usingNew = resolvedChoice === 'new' || !chosenAddress;
  const fieldErrors = errors.fieldErrors || {};

  function updateNewAddress(key, value) {
    setNewAddress((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setErrors((prev) => ({ ...prev, fieldErrors: { ...prev.fieldErrors, [key]: undefined } }));
    }
  }

  function updateContact(key, value) {
    if (key === 'contactName') setContactName(value);
    else setContactPhone(value);
    if (fieldErrors[key]) {
      setErrors((prev) => ({ ...prev, fieldErrors: { ...prev.fieldErrors, [key]: undefined } }));
    }
  }

  function validate() {
    const errs = {};
    if (contactName.trim().length < 2) {
      errs.contactName = 'Please enter who will receive the order (at least 2 characters).';
    }
    if (!PHONE_RE.test(contactPhone.trim())) {
      errs.contactPhone = 'Enter a valid contact phone number (10–15 digits).';
    }
    if (usingNew) {
      if (!newAddress.address.trim()) errs.address = 'Delivery address is required.';
      if (!newAddress.city.trim()) errs.city = 'City is required.';
      if (newAddress.pincode.trim() && !/^[0-9]{6}$/.test(newAddress.pincode.trim())) {
        errs.pincode = 'Enter a valid 6-digit pincode.';
      }
      if (newAddress.phone.trim() && !PHONE_RE.test(newAddress.phone.trim())) {
        errs.phone = 'Enter a valid phone number (10–15 digits) or leave it blank.';
      }
    } else if (!chosenAddress) {
      errs.address = 'Please choose a delivery address.';
    }
    return errs;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors({ fieldErrors: errs, form: '' });
      toast.error('Please fix the highlighted fields before placing your order.');
      return;
    }

    setBusy(true);
    setErrors({ fieldErrors: {}, form: '' });

    const payload = {
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      paymentMethod,
    };
    if (usingNew) {
      payload.newAddress = {
        label: newAddress.label.trim() || 'Home',
        address: newAddress.address.trim(),
        city: newAddress.city.trim(),
        pincode: newAddress.pincode.trim(),
        phone: newAddress.phone.trim() || contactPhone.trim(),
      };
    } else {
      payload.addressId = chosenAddress.id;
    }

    try {
      const order = await orderApi.place(payload);
      try {
        await refresh();
      } catch {
        // The server already cleared the cart; the next page load will resync it.
      }
      toast.success('Order placed successfully!');
      navigate(`/order-confirmation/${order.id}`, { replace: true });
    } catch (err) {
      if (err.fieldErrors) {
        setErrors({ fieldErrors: mapServerFieldErrors(err.fieldErrors), form: '' });
      } else {
        setErrors({ fieldErrors: {}, form: err.message || 'Could not place your order. Please try again.' });
      }
      toast.error(err.message || 'Could not place your order.');
    } finally {
      setBusy(false);
    }
  }

  if (cartLoading) {
    return (
      <div className="container section">
        <PageLoader label="Preparing your checkout…" />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            icon="🛒"
            title="Your cart is empty"
            message="Add a few dishes to your cart before heading to checkout."
            action={
              <Link to="/restaurants" className="btn btn-primary">
                Browse restaurants
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  if (addressesState.loading && !addressesState.data) {
    return (
      <div className="container section">
        <PageLoader label="Loading your saved addresses…" />
      </div>
    );
  }

  if (addressesState.error && !addressesState.data) {
    return (
      <div className="container section">
        <ErrorState
          title="We couldn't load your saved addresses"
          message={addressesState.error}
          onRetry={addressesState.reload}
        />
      </div>
    );
  }

  const unavailableItems = cart.items.filter((item) => !item.available);
  if (unavailableItems.length > 0) {
    return (
      <section className="section">
        <div className="container">
          <div className="card card-pad checkout-blocked">
            <div className="state-icon state-icon-error" aria-hidden="true">
              !
            </div>
            <h2>Some items in your cart are unavailable</h2>
            <p>
              {unavailableItems.map((item) => item.name).join(', ')}{' '}
              {unavailableItems.length === 1 ? 'is' : 'are'} no longer available from{' '}
              {cart.restaurantName}. Please remove the item{unavailableItems.length === 1 ? '' : 's'} to
              continue.
            </p>
            <Link to="/cart" className="btn btn-primary">
              Back to cart
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section section-tight">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="section-eyebrow">Secure checkout</span>
            <h1>Checkout</h1>
            <p className="page-subtitle">
              Review your delivery details and place your order from{' '}
              <strong>{cart.restaurantName}</strong>.
            </p>
          </div>
          <Link to="/cart" className="btn btn-outline">
            ← Back to cart
          </Link>
        </div>

        <form id="checkout-form" className="checkout-layout" onSubmit={handleSubmit} noValidate>
          <div className="checkout-main">
            {errors.form && (
              <div className="alert alert-danger" role="alert">
                {errors.form}
              </div>
            )}

            {/* Step 1: Delivery address */}
            <section className="card card-pad checkout-section" aria-labelledby="checkout-address-heading">
              <div className="checkout-section-head">
                <span className="step-num" aria-hidden="true">
                  1
                </span>
                <div>
                  <h2 id="checkout-address-heading">Delivery address</h2>
                  <p>Where should we bring your order?</p>
                </div>
              </div>

              {addresses.length > 0 ? (
                <div className="address-options" role="radiogroup" aria-label="Delivery address">
                  {addresses.map((addr) => {
                    const selected = resolvedChoice === String(addr.id);
                    return (
                      <label key={addr.id} className={`address-option${selected ? ' selected' : ''}`}>
                        <input
                          type="radio"
                          name="addressChoice"
                          value={String(addr.id)}
                          checked={selected}
                          onChange={() => setAddressChoice(String(addr.id))}
                        />
                        <div className="address-option-body">
                          <div className="address-option-top">
                            <strong>{addr.label || 'Address'}</strong>
                            {addr.isDefault && <span className="badge badge-green">Default</span>}
                          </div>
                          <span>
                            {addr.address}
                            {addr.city ? `, ${addr.city}` : ''}
                            {addr.pincode ? ` – ${addr.pincode}` : ''}
                          </span>
                          {addr.phone && <span className="address-phone">📞 {addr.phone}</span>}
                        </div>
                      </label>
                    );
                  })}

                  <label className={`address-option${usingNew ? ' selected' : ''}`}>
                    <input
                      type="radio"
                      name="addressChoice"
                      value="new"
                      checked={usingNew}
                      onChange={() => setAddressChoice('new')}
                    />
                    <div className="address-option-body">
                      <div className="address-option-top">
                        <strong>Use a new address</strong>
                      </div>
                      <span>Deliver this order somewhere else — we&apos;ll save it to your profile.</span>
                    </div>
                  </label>
                </div>
              ) : (
                <p className="checkout-new-hint">
                  You don&apos;t have any saved addresses yet. Enter your delivery address below and
                  we&apos;ll save it for next time.
                </p>
              )}

              {usingNew && (
                <div className="new-address-form">
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="addr-label">Label</label>
                      <input
                        id="addr-label"
                        className="input"
                        placeholder="Home, Work, Other"
                        maxLength={40}
                        value={newAddress.label}
                        onChange={(event) => updateNewAddress('label', event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="addr-city">
                        City <span className="required">*</span>
                      </label>
                      <input
                        id="addr-city"
                        className={`input${fieldErrors.city ? ' input-error' : ''}`}
                        placeholder="e.g. Hyderabad"
                        autoComplete="address-level2"
                        value={newAddress.city}
                        onChange={(event) => updateNewAddress('city', event.target.value)}
                      />
                      {fieldErrors.city && <p className="field-error">{fieldErrors.city}</p>}
                    </div>
                    <div className="field field-full">
                      <label htmlFor="addr-line">
                        Full address <span className="required">*</span>
                      </label>
                      <textarea
                        id="addr-line"
                        rows={2}
                        className={`input${fieldErrors.address ? ' input-error' : ''}`}
                        placeholder="Flat / house number, building, street, area"
                        autoComplete="street-address"
                        value={newAddress.address}
                        onChange={(event) => updateNewAddress('address', event.target.value)}
                      />
                      {fieldErrors.address && <p className="field-error">{fieldErrors.address}</p>}
                    </div>
                    <div className="field">
                      <label htmlFor="addr-pincode">Pincode</label>
                      <input
                        id="addr-pincode"
                        className={`input${fieldErrors.pincode ? ' input-error' : ''}`}
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="6-digit pincode"
                        autoComplete="postal-code"
                        value={newAddress.pincode}
                        onChange={(event) => updateNewAddress('pincode', event.target.value)}
                      />
                      {fieldErrors.pincode && <p className="field-error">{fieldErrors.pincode}</p>}
                    </div>
                    <div className="field">
                      <label htmlFor="addr-phone">Phone at this address</label>
                      <input
                        id="addr-phone"
                        className={`input${fieldErrors.phone ? ' input-error' : ''}`}
                        inputMode="tel"
                        placeholder="Contact number for delivery"
                        value={newAddress.phone}
                        onChange={(event) => updateNewAddress('phone', event.target.value)}
                      />
                      {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}
                    </div>
                  </div>
                </div>
              )}

              {fieldErrors.label && <p className="field-error">{fieldErrors.label}</p>}
            </section>

            {/* Step 2: Contact details */}
            <section className="card card-pad checkout-section" aria-labelledby="checkout-contact-heading">
              <div className="checkout-section-head">
                <span className="step-num" aria-hidden="true">
                  2
                </span>
                <div>
                  <h2 id="checkout-contact-heading">Contact details</h2>
                  <p>So the restaurant or rider can reach you about this order.</p>
                </div>
              </div>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="contact-name">
                    Contact name <span className="required">*</span>
                  </label>
                  <input
                    id="contact-name"
                    className={`input${fieldErrors.contactName ? ' input-error' : ''}`}
                    placeholder="Who is receiving the order?"
                    autoComplete="name"
                    value={contactName}
                    onChange={(event) => updateContact('contactName', event.target.value)}
                  />
                  {fieldErrors.contactName && <p className="field-error">{fieldErrors.contactName}</p>}
                </div>
                <div className="field">
                  <label htmlFor="contact-phone">
                    Contact phone <span className="required">*</span>
                  </label>
                  <input
                    id="contact-phone"
                    className={`input${fieldErrors.contactPhone ? ' input-error' : ''}`}
                    inputMode="tel"
                    placeholder="10-digit mobile number"
                    autoComplete="tel"
                    value={contactPhone}
                    onChange={(event) => updateContact('contactPhone', event.target.value)}
                  />
                  {fieldErrors.contactPhone && <p className="field-error">{fieldErrors.contactPhone}</p>}
                </div>
              </div>
            </section>

            {/* Step 3: Payment method */}
            <section className="card card-pad checkout-section" aria-labelledby="checkout-payment-heading">
              <div className="checkout-section-head">
                <span className="step-num" aria-hidden="true">
                  3
                </span>
                <div>
                  <h2 id="checkout-payment-heading">Payment method</h2>
                  <p>Choose how you&apos;d like to pay for this order.</p>
                </div>
              </div>

              <div className="payment-options" role="radiogroup" aria-label="Payment method">
                <label className={`payment-option${paymentMethod === 'COD' ? ' selected' : ''}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                  />
                  <span className="payment-icon" aria-hidden="true">
                    💵
                  </span>
                  <div className="payment-option-body">
                    <strong>Cash on Delivery</strong>
                    <span>Pay the delivery partner in cash when your food arrives.</span>
                  </div>
                </label>

                <label className={`payment-option${paymentMethod === 'ONLINE' ? ' selected' : ''}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="ONLINE"
                    checked={paymentMethod === 'ONLINE'}
                    onChange={() => setPaymentMethod('ONLINE')}
                  />
                  <span className="payment-icon" aria-hidden="true">
                    💳
                  </span>
                  <div className="payment-option-body">
                    <strong>
                      Online Payment <span className="badge badge-amber">Coming soon</span>
                    </strong>
                    <span>
                      The payment gateway isn&apos;t connected yet. You can place the order now — its
                      payment status will stay <em>Pending</em>.
                    </span>
                  </div>
                </label>
              </div>

              {fieldErrors.paymentMethod && <p className="field-error">{fieldErrors.paymentMethod}</p>}

              {paymentMethod === 'ONLINE' && (
                <div className="alert alert-info">
                  <strong>Heads up:</strong> online payments are not live yet. No money is collected now,
                  nothing has been charged, and this order will remain <strong>Payment pending</strong>{' '}
                  until a real payment gateway is integrated.
                </div>
              )}
            </section>
          </div>

          {/* Summary */}
          <aside className="checkout-aside">
            <div className="summary-card card">
              <div className="summary-head">
                <span className="summary-eyebrow">Order summary</span>
                <h2>{cart.restaurantName}</h2>
              </div>

              <ul className="checkout-items">
                {cart.items.map((item) => (
                  <li key={item.id}>
                    <span className="checkout-item-qty">{item.quantity}×</span>
                    <span className="checkout-item-name">{item.name}</span>
                    <span className="checkout-item-price">{formatCurrency(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>

              <div className="summary-lines">
                <div className="summary-line">
                  <span>
                    Subtotal ({cart.totalItems} {cart.totalItems === 1 ? 'item' : 'items'})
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
                  <span>Total payable</span>
                  <span>{formatCurrency(cart.total)}</span>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
                {busy && <span className="spinner spinner-sm spinner-light" aria-hidden="true" />}
                {busy ? 'Placing your order…' : `Place Order · ${formatCurrency(cart.total)}`}
              </button>

              <p className="summary-note">
                {paymentMethod === 'COD'
                  ? `Keep ${formatCurrency(cart.total)} ready in cash at delivery.`
                  : 'Online payment stays pending — nothing is charged now.'}
              </p>
              <p className="summary-note">
                <span aria-hidden="true">🔒</span> Your order is processed securely and prices are
                locked in at checkout.
              </p>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}
