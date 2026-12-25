import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';
import { formatDate, initials } from '../../utils/format';

export default function AdminDeliveryPartners() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => adminApi.deliveryPartners(), []);
  const partners = useMemo(() => data || [], [data]);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState('');

  const activeCount = partners.filter((partner) => partner.active).length;
  const inactiveCount = partners.length - activeCount;

  async function handleToggle() {
    if (!toggleTarget) return;
    setToggling(true);
    setToggleError('');
    const nextActive = !toggleTarget.active;
    try {
      await adminApi.setUserStatus(toggleTarget.id, nextActive);
      toast.success(
        `${toggleTarget.name} ${nextActive ? 'activated and can accept deliveries again' : 'deactivated and removed from the delivery pool'}.`,
      );
      setToggleTarget(null);
      reload();
    } catch (err) {
      setToggleError(err.message || 'Could not update this delivery partner.');
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Fleet</span>
          <h2 className="dash-page-title">Delivery Partners</h2>
          <p className="page-subtitle">
            Manage the riders who pick up and deliver orders. Deactivated riders can&apos;t log in or
            be assigned new orders.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="stat-grid stat-grid-3">
        <div className="stat-card stat-card-featured">
          <span className="stat-icon" aria-hidden="true">
            🛵
          </span>
          <span className="stat-label">Total delivery partners</span>
          <strong className="stat-value">{partners.length}</strong>
          <span className="stat-hint">Registered riders</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            ✅
          </span>
          <span className="stat-label">Active</span>
          <strong className="stat-value">{activeCount}</strong>
          <span className="stat-hint">Can accept deliveries</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            🚫
          </span>
          <span className="stat-label">Deactivated</span>
          <strong className="stat-value">{inactiveCount}</strong>
          <span className="stat-hint">Cannot log in</span>
        </div>
      </div>

      <div className="alert alert-info">
        <strong>Need to assign a rider manually?</strong> Open <Link to="/admin/orders">Orders</Link>{' '}
        and use “Assign delivery partner” on any order that is ready for pickup. Riders can also
        accept ready orders themselves from their Available Orders page.
      </div>

      {loading && !data ? (
        <PageLoader label="Loading delivery partners…" />
      ) : error ? (
        <ErrorState title="Couldn't load delivery partners" message={error} onRetry={reload} />
      ) : partners.length === 0 ? (
        <EmptyState
          icon="🛵"
          title="No delivery partners yet"
          message="Riders who register with the Delivery Partner role will appear here."
        />
      ) : (
        <div className="admin-partner-grid">
          {partners.map((partner) => (
            <article key={partner.id} className="admin-partner-card card">
              <div className="admin-partner-head">
                <span className="avatar avatar-lg" aria-hidden="true">
                  {initials(partner.name)}
                </span>
                <div className="admin-partner-info">
                  <h3>{partner.name}</h3>
                  <span>{partner.email}</span>
                  {partner.phone && <span>📞 {partner.phone}</span>}
                </div>
                <StatusBadge tone={partner.active ? 'green' : 'red'}>
                  {partner.active ? 'Active' : 'Deactivated'}
                </StatusBadge>
              </div>
              <div className="admin-partner-foot">
                <span className="muted-text">Joined {formatDate(partner.createdAt)}</span>
                <button
                  type="button"
                  className={`btn btn-sm ${partner.active ? 'btn-danger-outline' : 'btn-primary'}`}
                  onClick={() => {
                    setToggleError('');
                    setToggleTarget(partner);
                  }}
                >
                  {partner.active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {toggleTarget && (
        <ConfirmDialog
          title={
            toggleTarget.active
              ? `Deactivate ${toggleTarget.name}?`
              : `Activate ${toggleTarget.name}?`
          }
          message={
            toggleTarget.active
              ? `${toggleTarget.name} won't be able to log in, see available deliveries or receive new assignments. Orders already delivered stay in their history.`
              : `${toggleTarget.name} will be able to log in and accept deliveries from the available pool again.`
          }
          confirmLabel={toggleTarget.active ? 'Deactivate partner' : 'Activate partner'}
          tone={toggleTarget.active ? 'danger' : 'primary'}
          busy={toggling}
          onConfirm={handleToggle}
          onCancel={() => setToggleTarget(null)}
        >
          {toggleError && <p className="field-error">{toggleError}</p>}
        </ConfirmDialog>
      )}
    </div>
  );
}
