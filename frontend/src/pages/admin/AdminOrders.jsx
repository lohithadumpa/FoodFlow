import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import OrderDetails from '../../components/OrderDetails';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';
import {
  formatCurrency,
  formatDateTime,
  initials,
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
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'REJECTED', label: 'Rejected' },
];

function AssignPartnerModal({ order, onClose, onAssigned }) {
  const { data, loading, error, reload } = useFetch(() => adminApi.deliveryPartners(), []);
  const activePartners = useMemo(() => (data || []).filter((partner) => partner.active), [data]);
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedId) {
      setFormError('Please select a delivery partner first.');
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      await adminApi.assignOrder(order.id, Number(selectedId));
      onAssigned(order);
    } catch (err) {
      setFormError(err.message || 'Could not assign this delivery partner.');
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`Assign delivery partner`}
      subtitle={`Order #${order.id} · ${order.restaurantName} → ${order.contactName}`}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="submit"
            form="assign-partner-form"
            className="btn btn-primary"
            disabled={busy || loading || activePartners.length === 0}
          >
            {busy ? 'Assigning…' : 'Assign delivery partner'}
          </button>
        </>
      }
    >
      {loading && !data ? (
        <PageLoader label="Loading delivery partners…" compact />
      ) : error ? (
        <ErrorState title="Couldn't load delivery partners" message={error} onRetry={reload} />
      ) : (
        <form id="assign-partner-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="alert alert-danger" role="alert">
              {formError}
            </div>
          )}
          {activePartners.length === 0 ? (
            <div className="alert alert-warning">
              There are no active delivery partners right now. Activate a partner from the Delivery
              Partners page first.
            </div>
          ) : (
            <>
              <p className="field-hint">
                Choose an active partner. The order moves to “Rider assigned” and appears in their
                active deliveries. Riders can also accept ready orders themselves from the available
                pool.
              </p>
              <div className="assign-list" role="radiogroup" aria-label="Delivery partners">
                {activePartners.map((partner) => {
                  const selected = String(selectedId) === String(partner.id);
                  return (
                    <label
                      key={partner.id}
                      className={`assign-option${selected ? ' selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="assignPartner"
                        value={String(partner.id)}
                        checked={selected}
                        onChange={() => {
                          setSelectedId(String(partner.id));
                          if (formError) setFormError('');
                        }}
                      />
                      <span className="avatar avatar-sm" aria-hidden="true">
                        {initials(partner.name)}
                      </span>
                      <span className="assign-option-body">
                        <strong>{partner.name}</strong>
                        <span>
                          {partner.email}
                          {partner.phone ? ` · ${partner.phone}` : ''}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </form>
      )}
    </Modal>
  );
}

export default function AdminOrders() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const focus = searchParams.get('focus');

  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch(
    () => adminApi.orders(status || undefined),
    [status],
  );
  const orders = useMemo(() => data || [], [data]);

  const [viewOrderId, setViewOrderId] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter(
      (order) =>
        `#${order.id}`.includes(query) ||
        String(order.id) === query ||
        (order.customerName || '').toLowerCase().includes(query) ||
        (order.restaurantName || '').toLowerCase().includes(query) ||
        (order.deliveryPartnerName || '').toLowerCase().includes(query) ||
        (order.contactPhone || '').toLowerCase().includes(query),
    );
  }, [orders, search]);

  const focusId = focus ? Number(focus) : null;
  const activeViewId = viewOrderId ?? (focusId !== null && !Number.isNaN(focusId) ? focusId : null);
  const activeViewOrder =
    activeViewId !== null ? orders.find((order) => order.id === activeViewId) || null : null;

  function closeDetails() {
    setViewOrderId(null);
    if (searchParams.has('focus')) {
      const next = new URLSearchParams(searchParams);
      next.delete('focus');
      setSearchParams(next, { replace: true });
    }
  }

  function handleAssigned(order) {
    toast.success(
      `Order #${order.id} assigned. The order is now “Rider assigned” and in the partner's active deliveries.`,
    );
    setAssignTarget(null);
    reload();
  }

  const activeTab = TABS.find((tab) => tab.key === status);

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Central order system</span>
          <h2 className="dash-page-title">Orders</h2>
          <p className="page-subtitle">
            Every order across the platform — view its full history and assign a rider once the
            kitchen marks it ready.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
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

      <div className="list-toolbar card card-pad">
        <div className="search-field grow">
          <span aria-hidden="true">🔍</span>
          <label htmlFor="admin-orders-search" className="sr-only">
            Search orders
          </label>
          <input
            id="admin-orders-search"
            type="search"
            placeholder="Search by order #, customer, restaurant, rider or phone…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear order search"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <p className="results-head">
        {loading && !data
          ? 'Loading orders…'
          : `Showing ${filtered.length} of ${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`}
      </p>

      {loading && !data ? (
        <PageLoader label="Loading platform orders…" />
      ) : error ? (
        <ErrorState title="Couldn't load orders" message={error} onRetry={reload} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon="🧾"
          title={status ? `No ${activeTab?.label.toLowerCase()} orders` : 'No orders yet'}
          message={
            status
              ? 'Try another status tab to see the rest of the platform orders.'
              : 'Orders placed by customers will appear here in real time.'
          }
          action={
            status ? (
              <button type="button" className="btn btn-outline" onClick={() => setStatus('')}>
                Show all orders
              </button>
            ) : undefined
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No orders match your search"
          message="Try an order number, customer name, restaurant or delivery partner."
          action={
            <button type="button" className="btn btn-outline" onClick={() => setSearch('')}>
              Clear search
            </button>
          }
        />
      ) : (
        <div className="orders-list">
          {filtered.map((order) => {
            const meta = orderStatusMeta(order.status);
            const payMeta = paymentStatusMeta(order.paymentStatus);
            const canAssign =
              order.status === 'READY_FOR_PICKUP' && !order.deliveryPartnerId;
            return (
              <article key={order.id} className="admin-order-card card">
                <div className="order-card-top">
                  <div className="order-card-rest">
                    <div className="order-rest-avatar" aria-hidden="true">
                      {order.restaurantName.charAt(0)}
                    </div>
                    <div>
                      <h3>
                        Order #{order.id}{' '}
                        <span className="order-customer-name">· {order.restaurantName}</span>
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

                <div className="admin-order-grid">
                  <div className="admin-order-field">
                    <span className="info-label">Customer</span>
                    <strong>{order.customerName}</strong>
                    <span>
                      {order.contactName} · {order.contactPhone}
                    </span>
                  </div>
                  <div className="admin-order-field">
                    <span className="info-label">Drop address</span>
                    <strong>{order.deliveryAddress}</strong>
                    <span>
                      {paymentMethodLabel(order.paymentMethod)} · {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                  <div className="admin-order-field">
                    <span className="info-label">Delivery partner</span>
                    <strong>{order.deliveryPartnerName || 'Not assigned'}</strong>
                    <span>
                      {order.deliveryPartnerId
                        ? 'Assigned to this delivery'
                        : order.status === 'READY_FOR_PICKUP'
                          ? 'Ready — waiting for a rider'
                          : '—'}
                    </span>
                  </div>
                </div>

                <div className="order-card-items">
                  {order.items.map((item) => (
                    <span key={item.foodItemId} className="order-item-chip">
                      {item.quantity}× {item.foodName}
                    </span>
                  ))}
                </div>

                {(order.rejectionReason || order.cancellationReason) && (
                  <p className="order-reason">
                    {order.rejectionReason
                      ? `Rejected: ${order.rejectionReason}`
                      : `Cancelled: ${order.cancellationReason}`}
                  </p>
                )}

                <div className="order-card-bottom">
                  <div className="order-card-total">
                    <span>Order total</span>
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
                    {canAssign && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setAssignTarget(order)}
                      >
                        Assign delivery partner
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeViewId !== null && (
        <Modal
          title={`Order #${activeViewId}`}
          subtitle="Complete order, payment and status history"
          onClose={closeDetails}
          size="lg"
        >
          {activeViewOrder ? (
            <OrderDetails order={activeViewOrder} />
          ) : (
            <EmptyState
              icon="🔍"
              title="Order not in this view"
              message="Switch to the All orders tab or clear the search to see this order's details."
            />
          )}
        </Modal>
      )}

      {assignTarget && (
        <AssignPartnerModal
          key={assignTarget.id}
          order={assignTarget}
          onClose={() => setAssignTarget(null)}
          onAssigned={handleAssigned}
        />
      )}
    </div>
  );
}
