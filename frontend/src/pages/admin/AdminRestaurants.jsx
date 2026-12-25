import { useMemo, useState } from 'react';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import SmartImage from '../../components/SmartImage';
import ConfirmDialog from '../../components/ConfirmDialog';
import ReasonModal from '../../components/ReasonModal';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';
import {
  formatCurrency,
  formatDate,
  initials,
  restaurantStatusMeta,
} from '../../utils/format';

const TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'SUSPENDED', label: 'Suspended' },
  { key: 'REJECTED', label: 'Rejected' },
];

export default function AdminRestaurants() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => adminApi.restaurants(), []);
  const restaurants = useMemo(() => data || [], [data]);

  const [tab, setTab] = useState('ALL');
  const [search, setSearch] = useState('');

  const [approvingId, setApprovingId] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [rejectError, setRejectError] = useState('');

  const counts = useMemo(() => {
    const result = { ALL: restaurants.length, PENDING: 0, APPROVED: 0, SUSPENDED: 0, REJECTED: 0 };
    restaurants.forEach((restaurant) => {
      if (result[restaurant.status] !== undefined) result[restaurant.status] += 1;
    });
    return result;
  }, [restaurants]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return restaurants.filter((restaurant) => {
      const matchesTab = tab === 'ALL' || restaurant.status === tab;
      const matchesSearch =
        !query ||
        restaurant.name.toLowerCase().includes(query) ||
        (restaurant.ownerName || '').toLowerCase().includes(query) ||
        (restaurant.ownerEmail || '').toLowerCase().includes(query) ||
        (restaurant.cuisine || '').toLowerCase().includes(query) ||
        (restaurant.category || '').toLowerCase().includes(query) ||
        (restaurant.city || '').toLowerCase().includes(query);
      return matchesTab && matchesSearch;
    });
  }, [restaurants, tab, search]);

  const hasFilters = tab !== 'ALL' || Boolean(search);

  async function handleApprove(restaurant) {
    setApprovingId(restaurant.id);
    try {
      await adminApi.approveRestaurant(restaurant.id);
      toast.success(`${restaurant.name} approved — it's now live on FoodFlow.`);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not approve this restaurant.');
    } finally {
      setApprovingId(null);
    }
  }

  async function handleStatusChange() {
    if (!statusTarget) return;
    setStatusBusy(true);
    setStatusError('');
    const { restaurant, status } = statusTarget;
    try {
      await adminApi.setRestaurantStatus(restaurant.id, status);
      toast.success(
        status === 'SUSPENDED'
          ? `${restaurant.name} suspended and hidden from customers.`
          : `${restaurant.name} reactivated and live again.`,
      );
      setStatusTarget(null);
      reload();
    } catch (err) {
      setStatusError(err.message || 'Could not update this restaurant.');
    } finally {
      setStatusBusy(false);
    }
  }

  async function handleReject(reason) {
    if (!rejectTarget) return;
    setRejecting(true);
    setRejectError('');
    try {
      await adminApi.rejectRestaurant(rejectTarget.id, reason);
      toast.success(`${rejectTarget.name} rejected.`);
      setRejectTarget(null);
      reload();
    } catch (err) {
      setRejectError(err.message || 'Could not reject this restaurant.');
    } finally {
      setRejecting(false);
    }
  }

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Marketplace</span>
          <h2 className="dash-page-title">Restaurants</h2>
          <p className="page-subtitle">
            Approve new kitchens, suspend problem listings and reactivate them when resolved.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Filter restaurants by status">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`tab${tab === item.key ? ' active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label} ({counts[item.key] ?? 0})
          </button>
        ))}
      </div>

      <div className="list-toolbar card card-pad">
        <div className="search-field grow">
          <span aria-hidden="true">🔍</span>
          <label htmlFor="admin-rest-search" className="sr-only">
            Search restaurants
          </label>
          <input
            id="admin-rest-search"
            type="search"
            placeholder="Search by restaurant, owner, cuisine or city…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear restaurant search"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <p className="results-head">
        {loading && !data
          ? 'Loading restaurants…'
          : `Showing ${filtered.length} of ${restaurants.length} ${restaurants.length === 1 ? 'restaurant' : 'restaurants'}`}
      </p>

      {loading && !data ? (
        <PageLoader label="Loading restaurants…" />
      ) : error ? (
        <ErrorState title="Couldn't load restaurants" message={error} onRetry={reload} />
      ) : restaurants.length === 0 ? (
        <EmptyState
          icon="🏪"
          title="No restaurants yet"
          message="Restaurants registered by owners will appear here for approval."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No restaurants match your filters"
          message="Try another status tab or search term."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setTab('ALL');
                setSearch('');
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="admin-rest-grid">
          {filtered.map((restaurant) => {
            const meta = restaurantStatusMeta(restaurant.status);
            const busy = approvingId === restaurant.id;
            return (
              <article key={restaurant.id} className="admin-rest-card card">
                <div className="admin-rest-media">
                  <SmartImage
                    src={restaurant.imageUrl}
                    alt={restaurant.name}
                    className="admin-rest-img"
                  />
                  <span className="admin-rest-status">
                    <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                  </span>
                </div>
                <div className="admin-rest-body">
                  <div className="admin-rest-top">
                    <h3>{restaurant.name}</h3>
                    <span className="rating-chip">
                      ★ {restaurant.avgRating != null ? Number(restaurant.avgRating).toFixed(1) : 'New'}
                    </span>
                  </div>
                  <p className="restaurant-cuisine">
                    {restaurant.cuisine || 'Multi-cuisine'}
                    {restaurant.category ? ` · ${restaurant.category}` : ''}
                  </p>

                  <div className="admin-rest-owner">
                    <span className="avatar avatar-sm" aria-hidden="true">
                      {initials(restaurant.ownerName)}
                    </span>
                    <div>
                      <strong>{restaurant.ownerName}</strong>
                      <span>{restaurant.ownerEmail}</span>
                    </div>
                  </div>

                  <dl className="admin-rest-meta">
                    <div>
                      <dt>Location</dt>
                      <dd>
                        {restaurant.address}
                        {restaurant.city ? `, ${restaurant.city}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt>Delivery</dt>
                      <dd>
                        {formatCurrency(restaurant.deliveryFee)} fee · {restaurant.deliveryTimeMinutes}{' '}
                        min
                      </dd>
                    </div>
                    <div>
                      <dt>Registered</dt>
                      <dd>{formatDate(restaurant.createdAt)}</dd>
                    </div>
                    {restaurant.rejectionReason && (
                      <div className="admin-rest-reason">
                        <dt>Rejection reason</dt>
                        <dd>{restaurant.rejectionReason}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="admin-rest-actions">
                    {(restaurant.status === 'PENDING' || restaurant.status === 'REJECTED') && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleApprove(restaurant)}
                        disabled={busy}
                      >
                        {busy
                          ? 'Approving…'
                          : restaurant.status === 'REJECTED'
                            ? 'Approve anyway'
                            : 'Approve'}
                      </button>
                    )}
                    {restaurant.status === 'PENDING' && (
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => {
                          setRejectError('');
                          setRejectTarget(restaurant);
                        }}
                        disabled={busy}
                      >
                        Reject
                      </button>
                    )}
                    {restaurant.status === 'APPROVED' && (
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => {
                          setStatusError('');
                          setStatusTarget({ restaurant, status: 'SUSPENDED' });
                        }}
                      >
                        Suspend restaurant
                      </button>
                    )}
                    {restaurant.status === 'SUSPENDED' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setStatusError('');
                          setStatusTarget({ restaurant, status: 'APPROVED' });
                        }}
                      >
                        Reactivate restaurant
                      </button>
                    )}
                    {restaurant.status === 'REJECTED' && (
                      <span className="muted-text">Hidden from customers until approved.</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {hasFilters && !loading && filtered.length > 0 && (
        <p className="report-note">
          <span aria-hidden="true">ℹ️</span> Pending and rejected restaurants never appear to
          customers. Suspended restaurants stay in the database and can be reactivated at any time.
        </p>
      )}

      {statusTarget && (
        <ConfirmDialog
          title={
            statusTarget.status === 'SUSPENDED'
              ? `Suspend ${statusTarget.restaurant.name}?`
              : `Reactivate ${statusTarget.restaurant.name}?`
          }
          message={
            statusTarget.status === 'SUSPENDED'
              ? 'A suspended restaurant disappears from customer browsing and can no longer receive new orders. You can reactivate it at any time.'
              : 'The restaurant will be visible to customers again and can start receiving orders immediately.'
          }
          confirmLabel={
            statusTarget.status === 'SUSPENDED' ? 'Suspend restaurant' : 'Reactivate restaurant'
          }
          tone={statusTarget.status === 'SUSPENDED' ? 'danger' : 'primary'}
          busy={statusBusy}
          onConfirm={handleStatusChange}
          onCancel={() => setStatusTarget(null)}
        >
          {statusError && <p className="field-error">{statusError}</p>}
        </ConfirmDialog>
      )}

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
        >
          {rejectError && <p className="field-error">{rejectError}</p>}
        </ReasonModal>
      )}
    </div>
  );
}
