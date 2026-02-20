import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Contact, syncService, getErrorMessage } from '../services/api';
import {
  PhoneIcon,
  EnvelopeIcon,
  UserIcon,
  CalendarDaysIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';

interface ContactListProps {
  onRefresh?: () => void;
}

const ContactList: React.FC<ContactListProps> = ({ onRefresh }) => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

  const fetchContacts = async () => {
    try {
      const response = await syncService.getContacts();
      if (response.success) {
        setContacts(response.data);
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContactToDelete(null);
    };
    if (contactToDelete) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [contactToDelete]);

  const handleDeleteClick = (contact: Contact) => {
    setContactToDelete(contact);
  };

  const handleDeleteConfirm = async () => {
    const contact = contactToDelete;
    if (!contact?._id) return;
    setContactToDelete(null);
    try {
      setDeletingId(contact._id);
      const res = await syncService.deleteContact(contact._id);
      if (res.success) {
        toast.success('Contact deleted');
        onRefresh?.();
        fetchContacts();
      } else {
        toast.error(res.message || 'Failed to delete');
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteCancel = () => {
    setContactToDelete(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Synced':
        return <span className="badge-success">{status}</span>;
      case 'Failed':
        return <span className="badge-error">{status}</span>;
      default:
        return <span className="badge-warning">{status || 'Pending'}</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[240px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div
            className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-primary)]"
            aria-hidden
          />
          <p className="text-sm text-[var(--color-text-muted)]">Loading contacts…</p>
        </div>
      </div>
    );
  }

  if (contacts.length === 0) {
    return (
      <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/50 py-12 text-center">
        <UserIcon className="mb-3 h-12 w-12 text-[var(--color-text-muted)]/60" />
        <p className="text-sm font-medium text-[var(--color-text)]">No contacts yet</p>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Add a contact with the form to see it here.
        </p>
      </div>
    );
  }

  return (
    <>
      {contactToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={handleDeleteCancel}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="delete-modal-title" className="text-lg font-semibold text-[var(--color-text)]">
              Delete contact?
            </h3>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              Delete <strong>{contactToDelete.name}</strong>? This will remove from app, Google Contacts, and Sheet.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleDeleteCancel}
                className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deletingId === contactToDelete._id}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {deletingId === contactToDelete._id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-[var(--color-border)]">
              <th className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Name
              </th>
              <th className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Phone
              </th>
              <th className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Email
              </th>
              <th className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Status
              </th>
              <th className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Source
              </th>
              <th className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Row
              </th>
              <th className="pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Created
              </th>
              <th className="pb-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((contact) => (
              <tr
                key={contact._id}
                className="border-b border-[var(--color-border)]/80 transition-colors last:border-0 hover:bg-[var(--color-surface)]/60"
              >
                <td className="py-4 pr-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary-muted)] text-[var(--color-primary)]">
                      <UserIcon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-medium text-[var(--color-text)]">
                      {contact.name}
                    </span>
                  </div>
                </td>
                <td className="py-4 pr-4">
                  <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
                    <PhoneIcon className="h-4 w-4 shrink-0" />
                    {contact.phoneNumber}
                  </div>
                </td>
                <td className="py-4 pr-4">
                  {contact.email ? (
                    <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
                      <EnvelopeIcon className="h-4 w-4 shrink-0" />
                      {contact.email}
                    </div>
                  ) : (
                    <span className="text-sm text-[var(--color-text-muted)]/60">—</span>
                  )}
                </td>
                <td className="py-4 pr-4">{getStatusBadge(contact.syncStatus || 'Pending')}</td>
                <td className="py-4 pr-4 text-sm text-[var(--color-text-muted)]">
                  <span>{contact.source || 'Manual'}</span>
                  {contact.label && (
                    <span className="ml-1 text-[var(--color-text-muted)]/80">· {contact.label}</span>
                  )}
                </td>
                <td className="py-4 pr-4 text-sm text-[var(--color-text-muted)]">
                  {contact.sheetRowId ?? '—'}
                </td>
                <td className="py-4 pr-4 text-sm text-[var(--color-text-muted)]">
                  {contact.createdAt
                    ? new Date(contact.createdAt).toLocaleDateString()
                    : '—'}
                </td>
                <td className="py-4">
                  {contact.sheetRowId ? (
                    <button
                      type="button"
                      onClick={() => handleDeleteClick(contact)}
                      disabled={deletingId === contact._id}
                      className="rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      aria-label={`Delete ${contact.name}`}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  ) : (
                    <span className="text-xs text-[var(--color-text-muted)]/60" title="Not in sheet">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 md:hidden">
        {contacts.map((contact) => (
          <div
            key={contact._id}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/40 p-4 transition-colors active:bg-[var(--color-border)]/30"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-muted)] text-[var(--color-primary)]">
                  <UserIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--color-text)]">
                    {contact.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--color-text-muted)]">
                    <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{contact.phoneNumber}</span>
                  </p>
                  {contact.email && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--color-text-muted)]">
                      <EnvelopeIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{contact.email}</span>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {getStatusBadge(contact.syncStatus || 'Pending')}
                {contact.sheetRowId ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteClick(contact)}
                    disabled={deletingId === contact._id}
                    className="rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    aria-label={`Delete ${contact.name}`}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="text-xs text-[var(--color-text-muted)]/60" title="Not in sheet">—</span>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--color-border)]/60 pt-3 text-xs text-[var(--color-text-muted)]">
              {contact.sheetRowId && <span>Row {contact.sheetRowId}</span>}
              <span>{contact.source || 'Manual'}{contact.label ? ` · ${contact.label}` : ''}</span>
              {contact.createdAt && (
                <span className="flex items-center gap-1">
                  <CalendarDaysIcon className="h-3.5 w-3.5" />
                  {new Date(contact.createdAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default ContactList;
