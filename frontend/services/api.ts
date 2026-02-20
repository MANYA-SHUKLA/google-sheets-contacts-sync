import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface Contact {
  _id?: string;
  name: string;
  phoneNumber: string;
  email?: string;
  syncStatus?: string;
  source?: string;
  label?: string;
  sheetRowId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SyncHistoryEntry {
  _id: string;
  direction: string;
  status: string;
  message?: string;
  name?: string;
  phoneNumber?: string;
  createdAt: string;
}

export function getErrorMessage(err: any): string {
  const data = err?.response?.data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  return err?.message || 'Something went wrong';
}

export const syncService = {
  syncSheetToContacts: async (contact: Contact) => {
    const response = await api.post('/sync/sheets-to-contacts', contact);
    return response.data;
  },
  syncContactsToSheet: async (contact: Contact) => {
    const response = await api.post('/sync/contacts-to-sheets', contact);
    return response.data;
  },
  batchSync: async (contacts: Contact[]) => {
    const response = await api.post('/sync/batch-sync', { contacts });
    return response.data;
  },
  getContacts: async () => {
    const response = await api.get('/sync/contacts');
    return response.data;
  },
  pollContacts: async () => {
    const response = await api.get('/sync/poll-contacts');
    return response.data;
  },
  syncFromSheet: async () => {
    const response = await api.post('/sync/sync-from-sheet');
    return response.data;
  },
  getSyncHistory: async (limit?: number) => {
    const response = await api.get('/sync/history', { params: limit ? { limit } : {} });
    return response.data;
  },
  deleteContact: async (id: string) => {
    const response = await api.delete(`/sync/contacts/${id}`);
    return response.data;
  },
  syncDeletionsFromSheet: async () => {
    const response = await api.post('/sync/sync-deletions-from-sheet');
    return response.data;
  },
  syncDeletionsFromContacts: async () => {
    const response = await api.post('/sync/sync-deletions-from-contacts');
    return response.data;
  },
  deleteByRows: async (rowNumbers: number[]) => {
    const response = await api.post('/sync/delete-by-rows', { rowNumbers });
    return response.data;
  },
  deleteAllFromSheet: async () => {
    const response = await api.post('/sync/delete-all-from-sheet');
    return response.data;
  },
};