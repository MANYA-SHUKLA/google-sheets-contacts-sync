import React from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Contact, syncService, getErrorMessage } from '../services/api';

interface ContactFormProps {
  type: 'sheets-to-contacts' | 'contacts-to-sheets';
  onSuccess?: () => void;
}

const ContactForm: React.FC<ContactFormProps> = ({ type, onSuccess }) => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Contact>();

  const onSubmit = async (data: Contact) => {
    try {
      let response;
      if (type === 'sheets-to-contacts') {
        response = await syncService.syncSheetToContacts(data);
      } else {
        response = await syncService.syncContactsToSheet(data);
      }

      if (response.success) {
        toast.success('Contact synced successfully!');
        reset();
        if (onSuccess) onSuccess();
      } else {
        toast.error(response.message || 'Failed to sync contact');
      }
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--color-text)]">
          Name <span className="text-[var(--color-error)]">*</span>
        </label>
        <input
          {...register('name', { required: 'Name is required' })}
          className="input-base"
          placeholder="MANYA SHUKLA"
        />
        {errors.name && (
          <p className="mt-1 text-sm text-[var(--color-error)]">{errors.name.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--color-text)]">
          Phone number <span className="text-[var(--color-error)]">*</span>
        </label>
        <input
          {...register('phoneNumber', {
            required: 'Phone number is required',
            pattern: {
              value: /^[0-9+\-\s()]+$/,
              message: 'Invalid phone number format',
            },
          })}
          className="input-base"
          placeholder="8005586588"
        />
        {errors.phoneNumber && (
          <p className="mt-1 text-sm text-[var(--color-error)]">{errors.phoneNumber.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--color-text)]">
          Email <span className="text-[var(--color-text-muted)]">(optional)</span>
        </label>
        <input
          {...register('email', {
            pattern: {
              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
              message: 'Invalid email address',
            },
          })}
          className="input-base"
          placeholder="shuklamanya99@gmail.com"
        />
        {errors.email && (
          <p className="mt-1 text-sm text-[var(--color-error)]">{errors.email.message}</p>
        )}
      </div>

      <button type="submit" className="btn-primary w-full">
        {type === 'sheets-to-contacts' ? 'Sync to Google Contacts' : 'Sync to Google Sheets'}
      </button>
    </form>
  );
};

export default ContactForm;
