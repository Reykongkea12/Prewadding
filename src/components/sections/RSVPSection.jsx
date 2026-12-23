import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Info,
  Users,
  Loader2,
} from 'lucide-react';

import { UI_TEXT } from '../../data/uiText';
import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { RsvpService } from '../../services/guestStorage';
import { KhmerLotusMotif } from '../ornaments/KhmerOrnaments';

/**
 * RSVP form.
 *  - Public site (/): demo behaviour, nothing is saved.
 *  - Personal invitation (/invitation/:id): pass `guest` and the answer is saved
 *    in Firestore under this guest's invitation ID.
 *  - "Will attend" keeps the existing attending flow untouched.
 */
const RSVPSection = ({ lang, guest, onSubmitted }) => {
  const t = UI_TEXT[lang];
  const khmer = lang === 'kh';
  const emptyForm = { fullName: guest?.name || '', attendance: 'accept', guests: 2, message: '' };
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submittedEntry, setSubmittedEntry] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [giftAmount, setGiftAmount] = useState('');
  const [giftCurrency, setGiftCurrency] = useState('USD');
  const attendanceRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate() || submitting) return;
    setSubmitError('');

    const accepted = formData.attendance === 'accept';
    const entry = {
      ...formData,
      guests: accepted ? Number(formData.guests) : 0,
      submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if (guest) {
      setSubmitting(true);
      try {
        await RsvpService.submit({
          guest,
          attendance: accepted ? 'confirmed' : 'declined',
          guestCount: entry.guests,
          message: formData.message,
          giftAmount: accepted ? 0 : giftAmount,
          giftCurrency: accepted ? '' : giftCurrency,
        });
        onSubmitted?.(accepted ? 'confirmed' : 'declined');
      } catch (err) {
        console.error('RSVP failed:', err);
        setSubmitting(false);
        if (err && err.code === 'rsvp/already-submitted') {
          setSubmitError(t.rsvp.alreadySubmitted);
          return;
        }
        setSubmitError(t.rsvp.submitFailed);
        return;
      }
      setSubmitting(false);
    }

    setSubmittedEntry(entry);
  };

  const selectAttendance = (value) => {
    setFormData((prev) => ({ ...prev, attendance: value }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.fullName.trim()) {
      nextErrors.fullName = t.rsvp.errors.nameRequired;
    }
    const guestCount = Number(formData.guests);
    if (formData.attendance === 'accept' && (Number.isNaN(guestCount) || guestCount < 1 || guestCount > 10)) {
      nextErrors.guests = t.rsvp.errors.guestsInvalid;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRsvpSubmit = async (e) => {
    e.preventDefault();
    if (!validate() || submitting) return;
    setSubmitError('');

    const accepted = formData.attendance === 'accept';
    const entry = {
      ...formData,
      guests: accepted ? Number(formData.guests) : 0,
      submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if (guest) {
      setSubmitting(true);
      try {
        await RsvpService.submit({
          guest,
          attendance: accepted ? 'confirmed' : 'declined',
          guestCount: entry.guests,
          message: formData.message,
          giftAmount: accepted ? 0 : giftAmount,
          giftCurrency: accepted ? '' : giftCurrency,
        });
        onSubmitted?.(accepted ? 'confirmed' : 'declined');
      } catch (err) {
        console.error('RSVP failed:', err);
        setSubmitError(
          err?.code === 'rsvp/already-submitted' ? t.rsvp.alreadySubmitted : t.rsvp.submitFailed
        );
        setSubmitting(false);
        return;
      }
      setSubmitting(false);
    }

    setSubmittedEntry(entry);
  };

  const previousNote =
    guest && guest.rsvpStatus === 'confirmed'
      ? t.rsvp.previouslyConfirmed
      : guest && guest.rsvpStatus === 'declined'
      ? t.rsvp.previouslyDeclined
      : '';

  return (
    <section id="rsvp" className="py-20 sm:py-28 px-4 sm:px-6 bg-[#34291F] text-[#F8F4EC] relative">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <KhmerLotusMotif className="w-12 h-8 mx-auto mb-4 text-[#D5B77A]" />
          <p
            className={`text-xs tracking-[0.25em] uppercase text-[#D5B77A] mb-2 ${
              lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
            }`}
          >
            {t.rsvp.eyebrow}
          </p>
          <h2
            className={`font-serif text-3xl sm:text-5xl text-[#FFFFFF] mb-3 ${
              lang === 'kh' ? 'font-khmer leading-relaxed' : ''
            }`}
          >
            {t.rsvp.title}
          </h2>
          <p
            className={`text-sm sm:text-base text-[#F8F4EC]/80 ${
              lang === 'kh' ? 'font-khmer leading-loose' : ''
            }`}
          >
            {t.rsvp.subtitle}
          </p>
        </div>

        {previousNote && !submittedEntry && (
          <div className="mb-8 border border-[#D5B77A]/50 bg-[#2A2018] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#D5B77A]">
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <p className={lang === 'kh' ? 'font-khmer leading-relaxed' : 'leading-relaxed'}>
              {previousNote}
            </p>
          </div>
        )}

        <div className="bg-[#F8F4EC] text-[#34291F] border border-[#D5B77A] p-6 sm:p-12 shadow-2xl">
          {submittedEntry ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-6"
            >
              <CheckCircle2 className="w-12 h-12 text-[#8C6B43] mx-auto mb-4" />
              <h3
                className={`font-serif text-2xl sm:text-3xl text-[#34291F] mb-2 ${
                  lang === 'kh' ? 'font-khmer' : ''
                }`}
              >
                {t.rsvp.successTitle}
              </h3>
              <p
                className={`text-sm text-[#34291F]/80 mb-6 ${
                  lang === 'kh' ? 'font-khmer leading-loose' : ''
                }`}
              >
                {guest ? t.rsvp.successBodySaved : t.rsvp.successBody}
              </p>

              <div className="max-w-md mx-auto bg-[#FFFFFF] border border-[#D5B77A]/70 p-6 text-left space-y-2.5 text-sm">
                <p>
                  <strong className="text-[#8C6B43]">{t.rsvp.fullName}:</strong>{' '}
                  {submittedEntry.fullName}
                </p>
                <p>
                  <strong className="text-[#8C6B43]">{t.rsvp.attendance}:</strong>{' '}
                  {submittedEntry.attendance === 'accept' ? t.rsvp.accept : t.rsvp.decline}
                </p>
                {submittedEntry.attendance === 'accept' && (
                  <p>
                    <strong className="text-[#8C6B43]">{t.rsvp.guests}:</strong>{' '}
                    {submittedEntry.guests}
                  </p>
                )}
                {submittedEntry.message && (
                  <p>
                    <strong className="text-[#8C6B43]">{t.rsvp.message}:</strong> â€œ
                    {submittedEntry.message}â€
                  </p>
                )}
              </div>

               <button
                 type="button"
                 onClick={() => {
                   setSubmittedEntry(null);
                   setFormData(emptyForm);
                   setGiftAmount('');
                   setGiftCurrency('USD');
                 }}
                className={`mt-8 border border-[#34291F] px-6 py-3 text-xs tracking-[0.18em] uppercase text-[#34291F] hover:bg-[#34291F] hover:text-[#F8F4EC] transition-colors ${
                  lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                }`}
              >
                {t.rsvp.sendAnother}
              </button>
            </motion.div>
          ) : (
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="rsvp-name"
                  className={`block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2 ${
                    lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                  }`}
                >
                  {guest ? t.rsvp.respondingAs : `${t.rsvp.fullName} *`}
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  value={formData.fullName}
                  readOnly={Boolean(guest)}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder={t.rsvp.fullNamePlaceholder}
                  className={`w-full border px-4 py-3 text-sm text-[#34291F] focus:outline-none focus:border-[#8C6B43] ${
                    guest ? 'bg-[#F1E9DA] cursor-default' : 'bg-[#FFFFFF]'
                  } ${errors.fullName ? 'border-red-600' : 'border-[#D5B77A]/70'} ${
                    lang === 'kh' ? 'font-khmer' : ''
                  }`}
                />
                {errors.fullName && (
                  <p className={`mt-1.5 text-xs text-red-700 ${lang === 'kh' ? 'font-khmer' : ''}`}>
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div ref={attendanceRef}>
                <span
                  className={`block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2 ${
                    lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                  }`}
                >
                  {t.rsvp.attendance}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { value: 'accept', label: t.rsvp.accept },
                    { value: 'decline', label: t.rsvp.decline },
                  ].map((option) => (
                    <button
                      key={option.value}
                       type="button"
                       onClick={() => selectAttendance(option.value)}
                       className={`py-3 px-4 border text-xs sm:text-sm tracking-wider uppercase transition-colors ${
                        formData.attendance === option.value
                          ? 'bg-[#34291F] text-[#F8F4EC] border-[#34291F]'
                          : 'bg-[#FFFFFF] text-[#34291F] border-[#D5B77A]/70 hover:border-[#8C6B43]'
                      } ${lang === 'kh' ? 'font-khmer tracking-normal' : ''}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

               {/* Existing RSVP fields (guests / message / confirm button).
                   Kept in their own <form> so the gift form is never nested. */}
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {formData.attendance === 'accept' && (
                  <div>
                    <label
                      htmlFor="rsvp-guests"
                      className={`block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2 ${
                        lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                      }`}
                    >
                      {t.rsvp.guests}
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-[#8C6B43] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <select
                        id="rsvp-guests"
                        value={formData.guests}
                        onChange={(e) => setFormData({ ...formData, guests: Number(e.target.value) })}
                        className="w-full bg-[#FFFFFF] border border-[#D5B77A]/70 pl-10 pr-4 py-3 text-sm text-[#34291F] focus:outline-none focus:border-[#8C6B43]"
                      >
                        {[1, 2, 3, 4, 5, 6].map((num) => (
                          <option key={num} value={num}>
                            {num}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.guests && (
                      <p className={`mt-1.5 text-xs text-red-700 ${lang === 'kh' ? 'font-khmer' : ''}`}>
                        {errors.guests}
                      </p>
                    )}
                  </div>
                )}

                {formData.attendance === 'decline' && (
                  <div className="border border-[#D5B77A]/70 bg-[#F8F4EC]/60 p-4 sm:p-6 space-y-4">
                    <div className="text-center">
                      <img
                        src={COUPLE_CONFIG.gift?.qrImage}
                        alt="KHQR"
                        className="mx-auto max-w-[200px] w-full aspect-square object-contain border border-[#D5B77A] bg-white p-2"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    </div>
                    <dl className="max-w-sm mx-auto space-y-2 text-sm">
                      <div className="border-b border-[#D5B77A]/40 pb-2">
                        <dt className="text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold">Bank</dt>
                        <dd className="text-[#34291F]">{COUPLE_CONFIG.gift?.bankName}</dd>
                      </div>
                      <div className="border-b border-[#D5B77A]/40 pb-2">
                        <dt className="text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold">Account Holder</dt>
                        <dd className="text-[#34291F]">{COUPLE_CONFIG.gift?.accountName}</dd>
                      </div>
                      {COUPLE_CONFIG.gift?.accountNumber && (
                        <div className="border-b border-[#D5B77A]/40 pb-2">
                          <dt className="text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold">Account Number</dt>
                          <dd className="text-[#34291F] break-all">{COUPLE_CONFIG.gift?.accountNumber}</dd>
                        </div>
                      )}
                    </dl>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2">Gift Amount</label>
                        <input
                          type="number"
                          min="0"
                          value={giftAmount}
                          onChange={(e) => setGiftAmount(e.target.value)}
                          placeholder="0"
                          className="w-full bg-[#FFFFFF] border border-[#D5B77A]/70 px-4 py-3 text-sm text-[#34291F] focus:outline-none focus:border-[#8C6B43]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2">Currency</label>
                        <select
                          value={giftCurrency}
                          onChange={(e) => setGiftCurrency(e.target.value)}
                          className="w-full bg-[#FFFFFF] border border-[#D5B77A]/70 px-4 py-3 text-sm text-[#34291F] focus:outline-none focus:border-[#8C6B43]"
                        >
                          <option value="USD">USD — $</option>
                          <option value="KHR">KHR — ៛</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="rsvp-message"
                    className={`block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2 ${
                      lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                    }`}
                  >
                    {t.rsvp.message}
                  </label>
                  <textarea
                    id="rsvp-message"
                    rows={4}
                    maxLength={1000}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder={t.rsvp.messagePlaceholder}
                    className={`w-full bg-[#FFFFFF] border border-[#D5B77A]/70 px-4 py-3 text-sm text-[#34291F] focus:outline-none focus:border-[#8C6B43] ${
                      lang === 'kh' ? 'font-khmer' : ''
                    }`}
                  />
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className={`border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 ${
                      khmer ? 'font-khmer' : ''
                    }`}
                  >
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full inline-flex items-center justify-center gap-2 bg-[#34291F] text-[#F8F4EC] border border-[#D5B77A] py-4 text-xs sm:text-sm tracking-[0.22em] uppercase hover:bg-[#8C6B43] transition-colors font-medium disabled:opacity-60 ${
                    lang === 'kh' ? 'font-khmer tracking-normal' : ''
                  }`}
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? t.rsvp.sending : t.rsvp.submit}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default RSVPSection;


