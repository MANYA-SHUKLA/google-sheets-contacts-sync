import React, { useState, useEffect } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import { ArrowsRightLeftIcon, ArrowDownTrayIcon, DocumentArrowDownIcon } from '@heroicons/react/24/outline';
import ContactForm from '../components/ContactForm';
import ContactList from '../components/ContactList';
import BatchSyncForm from '../components/BatchSyncForm';
import Footer from '../components/Footer';
import { syncService, getErrorMessage } from '../services/api';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'sheets' | 'contacts' | 'batch'>('sheets');
  const [refreshKey, setRefreshKey] = useState(0);
  const [syncingIncoming, setSyncingIncoming] = useState(false);
  const [syncingFromSheet, setSyncingFromSheet] = useState(false);
  const [syncingDeletionsFromSheet, setSyncingDeletionsFromSheet] = useState(false);
  const [syncingDeletionsFromContacts, setSyncingDeletionsFromContacts] = useState(false);
  const [deleteByRowsInput, setDeleteByRowsInput] = useState('');
  const [deletingByRows, setDeletingByRows] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const refreshContacts = () => {
    setRefreshKey(prev => prev + 1);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDeleteAllModal(false);
    };
    if (showDeleteAllModal) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [showDeleteAllModal]);

  const handleSyncIncoming = async () => {
    try {
      setSyncingIncoming(true);
      const result = await syncService.pollContacts();
      if (result.success && result.data) {
        const { synced, skipped, message } = result.data;
        if (synced > 0 || skipped > 0) refreshContacts();
        if (message) toast.success(message);
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncingIncoming(false);
    }
  };

  const handleSyncFromSheet = async () => {
    try {
      setSyncingFromSheet(true);
      const result = await syncService.syncFromSheet();
      if (result.success && result.data) {
        const { created, skipped, failed, message } = result.data;
        if (created > 0 || failed > 0) refreshContacts();
        if (message) toast.success(message);
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncingFromSheet(false);
    }
  };

  const handleSyncDeletionsFromSheet = async () => {
    try {
      setSyncingDeletionsFromSheet(true);
      const result = await syncService.syncDeletionsFromSheet();
      if (result.success) {
        if (result.data?.deleted > 0) refreshContacts();
        toast.success(result.data?.message || result.message || 'Sync complete');
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncingDeletionsFromSheet(false);
    }
  };

  const handleDeleteByRows = async () => {
    const parsed = deleteByRowsInput.split(/[,\s]+/).map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n > 1);
    if (parsed.length === 0) {
      toast.error('Enter row numbers (e.g. 2, 3, 5). Row 1 is header.');
      return;
    }
    try {
      setDeletingByRows(true);
      const result = await syncService.deleteByRows(parsed);
      if (result.success) {
        if (result.data?.deleted > 0) refreshContacts();
        toast.success(result.data?.message || result.message || 'Deleted');
        setDeleteByRowsInput('');
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeletingByRows(false);
    }
  };

  const handleDeleteAllFromSheet = async () => {
    try {
      setDeletingAll(true);
      const result = await syncService.deleteAllFromSheet();
      if (result.success) {
        if (result.data?.deleted > 0) refreshContacts();
        toast.success(result.data?.message || result.message || 'Deleted');
        setShowDeleteAllModal(false);
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeletingAll(false);
    }
  };

  const handleSyncDeletionsFromContacts = async () => {
    try {
      setSyncingDeletionsFromContacts(true);
      const result = await syncService.syncDeletionsFromContacts();
      if (result.success) {
        if (result.data?.deleted > 0) refreshContacts();
        toast.success(result.data?.message || result.message || 'Sync complete');
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncingDeletionsFromContacts(false);
    }
  };

  const tabs = [
    { id: 'sheets' as const, label: 'Sheets → Contacts', short: 'Sheets' },
    { id: 'contacts' as const, label: 'Contacts → Sheets', short: 'Contacts' },
    { id: 'batch' as const, label: 'Batch Sync', short: 'Batch' },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="float-shape w-72 h-72 bg-[var(--color-primary)] top-20 -left-24" style={{ animationDelay: '0s' }} />
      <div className="float-shape w-96 h-96 bg-amber-200 top-1/3 right-0 translate-x-1/3" style={{ animationDelay: '-2s' }} />
      <div className="float-shape w-64 h-64 bg-teal-200 bottom-1/4 -left-16" style={{ animationDelay: '-4s' }} />
      <div className="float-shape w-48 h-48 bg-emerald-100 top-2/3 right-1/4" style={{ animationDelay: '-1s' }} />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--color-surface-elevated)',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-card)',
            boxShadow: 'var(--shadow-card-hover)',
          },
        }}
      />
      <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)]/90 backdrop-blur-md shadow-sm">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white shadow-md transition-transform hover:scale-110 hover:shadow-lg animate-float">
                <ArrowsRightLeftIcon className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[var(--color-text)] sm:text-2xl">
                  Sheets & Contacts Sync
                </h1>
                <p className="text-sm text-[var(--color-text-muted)]">
                  Two-way sync between Google Sheets and Contacts
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-teal-600 to-teal-800 shadow-xl animate-fade-in-up">
          <div className="relative z-20 flex flex-col items-center justify-center py-14 px-6 text-center sm:py-16">
            <h2 className="text-2xl font-bold text-white drop-shadow-lg sm:text-3xl md:text-4xl">
              Keep your contacts in sync
            </h2>
            <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">
              Connect Google Sheets and Google Contacts in both directions with one click.
            </p>
          </div>
        </div>
      </section>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-6 sm:mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <nav
            className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
            aria-label="Sync mode"
          >
            {tabs.map((tab, i) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-300 sm:px-5 hover:scale-105 active:scale-100 ${
                  activeTab === tab.id
                    ? 'bg-[var(--color-primary)] text-white shadow-lg shadow-teal-500/30'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]'
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.short}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          <div className="lg:col-span-1 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <section className="card card-hover p-5 sm:p-6 relative">
              <h2 className="mb-4 text-base font-semibold text-[var(--color-text)] sm:text-lg">
                {activeTab === 'sheets' && 'Add contact → Google Contacts'}
                {activeTab === 'contacts' && 'Add contact → Google Sheets'}
                {activeTab === 'batch' && 'Batch sync to Google Contacts'}
              </h2>
              {activeTab === 'sheets' && (
                <>
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={handleSyncFromSheet}
                      disabled={syncingFromSheet}
                      className="hover-lift inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-text)] transition-all hover:border-[var(--color-primary)]/50 disabled:opacity-60"
                    >
                      <DocumentArrowDownIcon className={`h-4 w-4 ${syncingFromSheet ? 'animate-pulse' : ''}`} />
                      {syncingFromSheet ? 'Syncing…' : 'Sync from Sheet'}
                    </button>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      Add rows in your Google Sheet, then click to create contacts (EDXSO Sync).
                    </span>
                  </div>
                  <ContactForm type="sheets-to-contacts" onSuccess={refreshContacts} />
                </>
              )}
              {activeTab === 'contacts' && (
                <ContactForm type="contacts-to-sheets" onSuccess={refreshContacts} />
              )}
              {activeTab === 'batch' && (
                <BatchSyncForm onSuccess={refreshContacts} />
              )}
            </section>
          </div>
          <div className="lg:col-span-2 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <section className="card card-hover overflow-hidden p-5 sm:p-6 relative">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[var(--color-text)] sm:text-lg">
                  Synced contacts
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncIncoming}
                    disabled={syncingIncoming}
                    className="hover-lift inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-text)] transition-all hover:border-[var(--color-primary)]/50 disabled:opacity-60"
                  >
                    <ArrowDownTrayIcon className={`h-4 w-4 ${syncingIncoming ? 'animate-pulse' : ''}`} />
                    {syncingIncoming ? 'Syncing…' : 'Sync incoming'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncDeletionsFromSheet}
                    disabled={syncingDeletionsFromSheet}
                    className="hover-lift inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-text)] transition-all hover:border-red-300 hover:bg-red-50 disabled:opacity-60"
                    title="Remove contacts that were deleted from the Sheet"
                  >
                    {syncingDeletionsFromSheet ? 'Syncing…' : 'Sync deletions (Sheet)'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncDeletionsFromContacts}
                    disabled={syncingDeletionsFromContacts}
                    className="hover-lift inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-text)] transition-all hover:border-red-300 hover:bg-red-50 disabled:opacity-60"
                    title="Remove contacts that were deleted from Google Contacts"
                  >
                    {syncingDeletionsFromContacts ? 'Syncing…' : 'Sync deletions (Contacts)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteAllModal(true)}
                    className="hover-lift inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition-all hover:bg-red-100 disabled:opacity-60"
                    title="Delete all contacts in the sheet (app, sheet, Google Contacts). Does not touch other Gmail contacts."
                  >
                    Delete all (sheet only)
                  </button>
                </div>
              </div>
              {showDeleteAllModal && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                  onClick={() => !deletingAll && setShowDeleteAllModal(false)}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="delete-all-modal-title"
                >
                  <div
                    className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h3 id="delete-all-modal-title" className="text-lg font-semibold text-[var(--color-text)]">
                      Delete all contacts in sheet?
                    </h3>
                    <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                      This will remove all synced contacts from the app, the Google Sheet, and Google Contacts (EDXSO Sync / EDXSO Incoming only). Your other Gmail contacts will not be affected.
                    </p>
                    <div className="mt-6 flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => !deletingAll && setShowDeleteAllModal(false)}
                        disabled={deletingAll}
                        className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteAllFromSheet}
                        disabled={deletingAll}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                      >
                        {deletingAll ? 'Deleting…' : 'Delete all'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]/40 p-3">
                <span className="text-sm font-medium text-[var(--color-text)]">Delete by row:</span>
                <input
                  type="text"
                  value={deleteByRowsInput}
                  onChange={(e) => setDeleteByRowsInput(e.target.value)}
                  placeholder="2, 3, 5"
                  className="input-base max-w-[140px] py-1.5 text-sm"
                  disabled={deletingByRows}
                />
                <button
                  type="button"
                  onClick={handleDeleteByRows}
                  disabled={deletingByRows}
                  className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                >
                  {deletingByRows ? 'Deleting…' : 'Delete'}
                </button>
                <span className="text-xs text-[var(--color-text-muted)]">Row 1 = header</span>
              </div>
              <ContactList key={refreshKey} onRefresh={refreshContacts} />
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
