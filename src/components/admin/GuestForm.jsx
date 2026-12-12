import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';

import { GUEST_CATEGORIES } from '../../services/guestStorage';

const PHONE_REGEX = /^[+\d][\d\s\-()]{5,19}$/;

/**
 * Modal form for adding / editing a guest (name + optional phone).
 * `initial` = guest object when editing, null when adding.
 */
export default function GuestForm({ open, initial, onClose, onSubmit }) {
  const [values, setValues] = useState({ name: '', phone: '', category: 'Other' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (open) {
      setValues({
        name: initial?.name || '',
        phone: initial?.phone || '',
        category: GUEST_CATEGORIES.includes(initial?.category) ? initial.category : 'Other',
      });
      setErrors({});
      setSubmitError('');
      setSaving(false);
    }
  }, [open, initial]);

  if (!open) return null;

  const validate = () => {
    const next = {};
    const name = values.name.trim();
    const phone = values.phone.trim();
    if (!name) next.name = 'Guest name is required.';
    else if (name.length > 80) next.name = 'Name must be 80 characters or fewer.';
    if (phone && !PHONE_REGEX.test(phone)) next.phone = 'Enter a valid phone number (digits, +, spaces).';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit({ name: values.name, phone: values.phone, category: values.category });
    } catch (err) {
      console.error(err);
      setSubmitError(err.message || 'Could not save the guest. Please try again.');
      setSaving(false);
    }
  };

  const inputClass = (hasError) =>
    `w-full border bg-white px-4 py-3 text-sm text-[#34291F] focus:border-[#8C6B43] focus:outline-none ${
      hasError ? 'border-red-500' : 'border-[#D5B77A]/70'
    }`;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#34291F]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-form-title"
      onClick={saving ? undefined : onClose}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md border border-[#D5B77A] bg-[#F8F4EC] p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close"
          className="absolute right-3 top-3 p-2 text-[#34291F]/70 hover:text-[#34291F]"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 id="guest-form-title" className="mb-1 font-serif text-xl text-[#34291F]">
          {initial ? 'Edit Guest' : 'Add Guest'}
        </h2>
        <div className="mb-6 h-px w-12 bg-[#D5B77A]" />

        <div className="space-y-5">
          <div>
            <label htmlFor="guest-name" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-[#8C6B43]">
              Guest name *
            </label>
            <input
              id="guest-name"
              type="text"
              value={values.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
              className={inputClass(errors.name)}
              placeholder="e.g. Sok Dara"
              autoFocus
            />
            {errors.name && <p className="mt-1.5 text-xs text-red-700">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="guest-phone" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-[#8C6B43]">
              Phone (optional)
            </label>
            <input
              id="guest-phone"
              type="tel"
              value={values.phone}
              onChange={(e) => setValues({ ...values, phone: e.target.value })}
              className={inputClass(errors.phone)}
              placeholder="e.g. 012 345 678"
            />
            {errors.phone && <p className="mt-1.5 text-xs text-red-700">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="guest-category" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-[#8C6B43]">
              Guest category
            </label>
            <select
              id="guest-category"
              value={values.category}
              onChange={(e) => setValues({ ...values, category: e.target.value })}
              className={inputClass(false)}
            >
              {GUEST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        {submitError && (
          <p className="mt-4 border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
            {submitError}
          </p>
        )}

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="border border-[#D5B77A] px-5 py-2.5 text-sm text-[#34291F] hover:bg-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 border border-[#D5B77A] bg-[#34291F] px-5 py-2.5 text-sm text-[#F8F4EC] hover:bg-[#8C6B43] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {initial ? 'Save changes' : 'Add guest'}
          </button>
        </div>
      </form>
    </div>
  );
}
