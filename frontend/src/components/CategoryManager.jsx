import { useState } from 'react';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';

/**
 * Reusable admin manager for a simple named list (food or restaurant categories).
 * onCreate / onUpdate / onDelete should throw an Error with a user-friendly message on failure.
 */
export default function CategoryManager({ title, description, icon = '🍽️', items = [], onCreate, onUpdate, onDelete }) {
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const [editing, setEditing] = useState(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  const inputId = `new-category-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  async function handleCreate(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Category name is required.');
      return;
    }
    setCreating(true);
    setFormError('');
    try {
      await onCreate(trimmed);
      setName('');
    } catch (err) {
      setFormError(err.message || 'Could not create this category.');
    } finally {
      setCreating(false);
    }
  }

  function openEdit(category) {
    setEditing(category);
    setEditName(category.name);
    setEditError('');
  }

  async function handleRename(event) {
    event.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError('Category name is required.');
      return;
    }
    setSavingEdit(true);
    setEditError('');
    try {
      await onUpdate(editing.id, trimmed);
      setEditing(null);
    } catch (err) {
      setEditError(err.message || 'Could not rename this category.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await onDelete(deleting.id);
      setDeleting(null);
    } catch (err) {
      setDeleteError(err.message || 'Could not delete this category.');
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section className="card card-pad category-manager">
      <div className="category-manager-head">
        <div className="section-icon" aria-hidden="true">
          {icon}
        </div>
        <div>
          <h2 className="h3">{title}</h2>
          <p className="muted-text">{description}</p>
        </div>
      </div>

      <form className="inline-form" onSubmit={handleCreate} noValidate>
        <div className="field grow">
          <label htmlFor={inputId} className="sr-only">
            New category name
          </label>
          <input
            id={inputId}
            className={`input${formError ? ' input-error' : ''}`}
            placeholder="Add a new category…"
            value={name}
            maxLength={80}
            onChange={(event) => {
              setName(event.target.value);
              if (formError) setFormError('');
            }}
          />
          {formError && <p className="field-error">{formError}</p>}
        </div>
        <button type="submit" className="btn btn-primary" disabled={creating}>
          {creating ? 'Adding…' : 'Add category'}
        </button>
      </form>

      {items.length === 0 ? (
        <p className="muted-text category-empty">No categories yet. Add the first one above.</p>
      ) : (
        <ul className="category-list">
          {items.map((category) => (
            <li key={category.id} className="category-row">
              <span className="category-row-name">{category.name}</span>
              <div className="category-row-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(category)}>
                  Rename
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => {
                    setDeleteError('');
                    setDeleting(category);
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal
          title="Rename category"
          onClose={savingEdit ? () => {} : () => setEditing(null)}
          size="sm"
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setEditing(null)}
                disabled={savingEdit}
              >
                Cancel
              </button>
              <button type="submit" form="rename-category-form" className="btn btn-primary" disabled={savingEdit}>
                {savingEdit ? 'Saving…' : 'Save name'}
              </button>
            </>
          }
        >
          <form id="rename-category-form" onSubmit={handleRename} noValidate>
            <div className="field">
              <label htmlFor="rename-category-input">
                Category name <span className="required">*</span>
              </label>
              <input
                id="rename-category-input"
                className={`input${editError ? ' input-error' : ''}`}
                value={editName}
                maxLength={80}
                onChange={(event) => {
                  setEditName(event.target.value);
                  if (editError) setEditError('');
                }}
                autoFocus
              />
              {editError && <p className="field-error">{editError}</p>}
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete category?"
          message={`“${deleting.name}” will be permanently removed. Categories still used by food items or restaurants cannot be deleted.`}
          confirmLabel="Delete category"
          tone="danger"
          busy={deleteBusy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        >
          {deleteError && <p className="field-error">{deleteError}</p>}
        </ConfirmDialog>
      )}
    </section>
  );
}
