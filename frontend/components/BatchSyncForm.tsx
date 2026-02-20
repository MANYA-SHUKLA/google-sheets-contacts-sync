import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { syncService, getErrorMessage } from '../services/api';

const BatchSyncForm: React.FC<{ onSuccess?: () => void }> = ({ onSuccess }) => {
  const [contacts, setContacts] = useState('');
  const [loading, setLoading] = useState(false);

  const parseContacts = () => {
    const lines = contacts.split('\n').filter((line) => line.trim());
    return lines.map((line) => {
      const [name, phoneNumber, email] = line.split(',').map((item) => item.trim());
      return { name, phoneNumber, email: email || '' };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);
      const parsedContacts = parseContacts();

      if (parsedContacts.length === 0) {
        toast.error('Please enter at least one contact');
        return;
      }

      const response = await syncService.batchSync(parsedContacts);

      if (response.success) {
        const successCount = response.data.filter((r: any) => r.status === 'success').length;
        const failedCount = response.data.filter((r: any) => r.status === 'failed').length;
        const skippedCount = response.data.filter((r: any) => r.status === 'skipped').length;

        toast.success(
          `Batch sync: ${successCount} success, ${failedCount} failed, ${skippedCount} skipped`
        );

        setContacts('');
        if (onSuccess) onSuccess();
      }
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--color-text)]">
          Contacts (one per line)
        </label>
        <textarea
          value={contacts}
          onChange={(e) => setContacts(e.target.value)}
          rows={8}
          className="input-base min-h-[160px] resize-y font-mono text-sm"
          placeholder="MANYA SHUKLA, 8005586588, shuklamanya99@gmail.com&#10;John Doe, +1234567890, john@example.com&#10;Jane Smith, +9876543210"
          disabled={loading}
        />
        <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
          Format: Name, Phone, Email. Email optional. Comma-separated.
        </p>
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? 'Syncing…' : 'Batch sync to Google Contacts'}
      </button>
    </form>
  );
};

export default BatchSyncForm;
