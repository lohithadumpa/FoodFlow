import { useMemo, useState } from 'react';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';
import {
  formatDate,
  initials,
  restaurantStatusMeta,
  roleLabel,
} from '../../utils/format';

const ROLE_TABS = [
  { key: '', label: 'All roles' },
  { key: 'CUSTOMER', label: 'Customers' },
  { key: 'RESTAURANT_OWNER', label: 'Restaurant Owners' },
  { key: 'DELIVERY_PARTNER', label: 'Delivery Partners' },
  { key: 'ADMIN', label: 'Admins' },
];

export default function AdminUsers() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => adminApi.users(), []);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState('');

  const users = useMemo(() => data || [], [data]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesRole = !role || user.role === role;
      const matchesSearch =
        !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        (user.phone || '').toLowerCase().includes(query) ||
        (user.restaurantName || '').toLowerCase().includes(query);
      return matchesRole && matchesSearch;
    });
  }, [users, role, search]);

  const hasFilters = Boolean(role || search);

  async function handleToggle() {
    if (!toggleTarget) return;
    setToggling(true);
    setToggleError('');
    const nextActive = !toggleTarget.active;
    try {
      await adminApi.setUserStatus(toggleTarget.id, nextActive);
      toast.success(
        `${toggleTarget.name} ${nextActive ? 'activated and can log in again' : 'deactivated and can no longer log in'}.`,
      );
      setToggleTarget(null);
      reload();
    } catch (err) {
      setToggleError(err.message || 'Could not update this user.');
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Account management</span>
          <h2 className="dash-page-title">Users</h2>
          <p className="page-subtitle">
            Review every account on FoodFlow. Deactivated users keep their data but can&apos;t log
            in until you reactivate them.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <div className="list-toolbar card card-pad">
        <div className="search-field grow">
          <span aria-hidden="true">🔍</span>
          <label htmlFor="users-search" className="sr-only">
            Search users
          </label>
          <input
            id="users-search"
            type="search"
            placeholder="Search by name, email, phone or restaurant…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear user search"
            >
              ×
            </button>
          )}
        </div>
        <div className="chip-row" role="group" aria-label="Filter users by role">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.key || 'ALL'}
              type="button"
              className={`chip${role === tab.key ? ' active' : ''}`}
              onClick={() => setRole(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <p className="results-head">
        {loading && !data
          ? 'Loading users…'
          : `Showing ${filtered.length} of ${users.length} ${users.length === 1 ? 'user' : 'users'}`}
      </p>

      {loading && !data ? (
        <PageLoader label="Loading users…" />
      ) : error ? (
        <ErrorState title="Couldn't load users" message={error} onRetry={reload} />
      ) : users.length === 0 ? (
        <EmptyState
          icon="👥"
          title="No users yet"
          message="Registered customers, owners and delivery partners will appear here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No users match your filters"
          message="Try a different search term or role."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setSearch('');
                setRole('');
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="card card-pad">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Restaurant</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const restaurantMeta = user.restaurantStatus
                    ? restaurantStatusMeta(user.restaurantStatus)
                    : null;
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="user-cell">
                          <span className="avatar avatar-sm">{initials(user.name)}</span>
                          <div>
                            <strong>{user.name}</strong>
                            <span>{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="cell-nowrap">{user.phone || '—'}</td>
                      <td>
                        <span className="badge badge-gray">{roleLabel(user.role)}</span>
                      </td>
                      <td>
                        {user.restaurantName ? (
                          <div className="restaurant-cell">
                            <strong>{user.restaurantName}</strong>
                            {restaurantMeta && (
                              <StatusBadge tone={restaurantMeta.tone}>
                                {restaurantMeta.label}
                              </StatusBadge>
                            )}
                          </div>
                        ) : (
                          <span className="muted-text">—</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge tone={user.active ? 'green' : 'red'}>
                          {user.active ? 'Active' : 'Deactivated'}
                        </StatusBadge>
                      </td>
                      <td className="cell-nowrap">{formatDate(user.createdAt)}</td>
                      <td>
                        {user.role === 'ADMIN' ? (
                          <span className="muted-text cell-nowrap">Protected</span>
                        ) : (
                          <button
                            type="button"
                            className={`btn btn-sm ${user.active ? 'btn-danger-outline' : 'btn-primary'}`}
                            onClick={() => {
                              setToggleError('');
                              setToggleTarget(user);
                            }}
                          >
                            {user.active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {hasFilters && (
            <p className="report-note">
              <span aria-hidden="true">ℹ️</span> Admin accounts are protected and can&apos;t be
              deactivated from user management.
            </p>
          )}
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
              ? `${toggleTarget.name} (${roleLabel(toggleTarget.role)}) won't be able to log in until you reactivate the account. Their orders and data stay intact.`
              : `${toggleTarget.name} (${roleLabel(toggleTarget.role)}) will be able to log in and use FoodFlow again with their existing account.`
          }
          confirmLabel={toggleTarget.active ? 'Deactivate account' : 'Activate account'}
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
