import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Heart,
  ImagePlus,
  Info,
  Loader2,
  QrCode,
  X,
} from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import {
  MAX_GIFT_AMOUNT,
  RECEIPT_ACCEPT,
  formatGiftAmount,
  submitWeddingGift,
  validateReceiptFile,
} from '../../services/weddingGifts';
import { KbachCornerOrnament, KhmerLotusMotif } from '../ornaments/KhmerOrnaments';

/**
 * Wedding Gift panel rendered INSIDE RSVPSection (no own section, no route)
 * when the guest chooses "cannot attend".
 *   Left  — ABA KHQR from COUPLE_CONFIG.gift (Admin → Wedding Content).
 *   Right — Remote Gift Form saved to Firestore weddingGifts, with an optional
 *           receipt screenshot in Firebase Storage wedding/gift-receipts.
 * attendanceType and paymentStatus are forced in weddingGifts.js and by
 * firestore.rules, so a gift always arrives as 'pending_verification'.
 */
const PHONE_REGEX = /^[+\d][\d\s\-()]{5,19}$/;
const EMPTY_FORM = { fullName: '', phone: '', amount: '', currency: 'USD', message: '', attend: false };

const formatFileSize = (bytes) => {
  const size = Number(bytes) || 0;
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(size / 1024))} KB`;
};

const fieldClass = (invalid, extra = '') =>
  `w-full bg-[#F8F4EC]/60 border px-4 py-3 text-sm text-[#34291F] focus:outline-none focus:border-[#8C6B43] ${
    invalid ? 'border-red-600' : 'border-[#D5B77A]/70'
  } ${extra}`;

const WeddingGiftForm = ({ lang, initialName = '', onBack }) => {
  const t = UI_TEXT[lang].giftRemote;
  const cfg = COUPLE_CONFIG.gift || {};
  const khmer = lang === 'kh';

  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, fullName: initialName || '' }));
  const [errors, setErrors] = useState({});
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState('');
  const [receiptError, setReceiptError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const [qrError, setQrError] = useState(false);
  const [copied, setCopied] = useState(false);
  const receiptInputRef = useRef(null);
  const submittingRef = useRef(false);

  // Prefill the gift name from the RSVP name while the gift name is still
  // empty (a guest may open the panel before typing their name).
  useEffect(() => {
    if (submitted || !initialName) return;
    setForm((prev) => (prev.fullName ? prev : { ...prev, fullName: initialName }));
  }, [initialName, submitted]);

  // Object URL preview for the selected receipt image; revoked when replaced.
  useEffect(() => {
    if (!receiptFile) {
      setReceiptPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(receiptFile);
    setReceiptPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [receiptFile]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const receiptErrorMessage = (err) => {
    if (err && err.code === 'receipt/size') return t.errors.receiptSize;
    if (err && err.code === 'receipt/empty') return t.errors.receiptEmpty;
    return t.errors.receiptType;
  };

  const handleReceiptChange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateReceiptFile(file);
      setReceiptError('');
      setReceiptFile(file);
    } catch (err) {
      setReceiptError(receiptErrorMessage(err));
      setReceiptFile(null);
    }
  };

  const handleCopy = async () => {
    if (!cfg.accountNumber) return;
    try {
      await navigator.clipboard.writeText(cfg.accountNumber.replace(/\s/g, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Unable to copy account number:', err);
    }
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = t.errors.nameRequired;
    const phone = form.phone.trim();
    if (phone && !PHONE_REGEX.test(phone)) next.phone = t.errors.phoneInvalid;
    const rawAmount = String(form.amount).trim();
    if (!rawAmount) {
      next.amount = t.errors.amountRequired;
    } else {
      const amount = Number(rawAmount);
      const normalized = form.currency === 'KHR' ? Math.round(amount) : Math.round(amount * 100) / 100;
      if (!Number.isFinite(amount) || normalized <= 0) next.amount = t.errors.amountInvalid;
      else if (amount > MAX_GIFT_AMOUNT) next.amount = t.errors.amountTooLarge;
    }
    if (!form.attend) next.attend = t.errors.attendRequired;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setSubmitError('');
    if (receiptFile) {
      try {
        validateReceiptFile(receiptFile);
      } catch (err) {
        setReceiptError(receiptErrorMessage(err));
        setReceiptFile(null);
        return;
      }
    }
    if (!validate()) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const saved = await submitWeddingGift({
        guestName: form.fullName,
        phone: form.phone,
        amount: form.amount,
        currency: form.currency,
        message: form.message,
        receiptFile,
      });
      setSubmitted(saved);
      setForm(EMPTY_FORM);
      setErrors({});
      setSubmitError('');
      setReceiptError('');
      setReceiptFile(null);
    } catch (err) {
      console.error('Wedding gift submission failed:', err);
      setSubmitError(lang === 'en' && err && err.message ? err.message : t.errors.submitFailed);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const labelClass = `block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2 ${
    khmer ? 'font-khmer tracking-normal text-sm' : ''
  }`;
  const errorClass = `mt-1.5 text-xs text-red-700 ${khmer ? 'font-khmer' : ''}`;
  const optionalClass = `normal-case tracking-normal font-normal text-[#34291F]/55 ${
    khmer ? 'font-khmer' : ''
  }`;
  const bodyText = khmer ? 'font-khmer leading-relaxed' : 'leading-relaxed';

  return (
    <div className="relative border border-[#D5B77A] bg-[#F1E9DA]/45 p-4 text-left text-[#34291F] sm:p-8">
      {/* Heading — Khmer and English are always shown together */}
      <div className="mx-auto mb-7 max-w-2xl text-center">
        <KhmerLotusMotif className="mx-auto mb-3 h-7 w-10 text-[#8C6B43]" />
        <p
          className={`mb-2 text-xs tracking-[0.25em] uppercase text-[#8C6B43] ${
            khmer ? 'font-khmer tracking-normal text-sm' : ''
          }`}
        >
          {t.eyebrow}
        </p>
        <h3
          className={`font-serif text-2xl text-[#34291F] sm:text-4xl ${
            khmer ? 'font-khmer leading-relaxed' : ''
          }`}
        >
          {t.title}
        </h3>
        <p className={`mb-3 text-base text-[#8C6B43] sm:text-lg ${khmer ? 'font-serif italic' : 'font-khmer'}`}>
          {t.titleAlt}
        </p>
        <p className={`text-sm text-[#34291F]/80 sm:text-base ${bodyText}`}>{t.description}</p>
        <p
          className={`mt-2 text-xs text-[#34291F]/65 sm:text-sm ${
            khmer ? 'leading-relaxed' : 'font-khmer leading-loose'
          }`}
        >
          {t.descriptionAlt}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-5 lg:gap-6">
        {/* LEFT: ABA KHQR */}
        <div className="relative border border-[#D5B77A] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-2">
          <KbachCornerOrnament className="absolute left-2 top-2 h-10 w-10 text-[#D5B77A]" />
          <KbachCornerOrnament className="absolute right-2 top-2 h-10 w-10 rotate-90 text-[#D5B77A]" />
          <KbachCornerOrnament className="absolute bottom-2 left-2 h-10 w-10 -rotate-90 text-[#D5B77A]" />
          <KbachCornerOrnament className="absolute bottom-2 right-2 h-10 w-10 rotate-180 text-[#D5B77A]" />

          <div className="text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#D5B77A] text-[#8C6B43]">
              <Gift className="h-5 w-5" />
            </div>
            <h4
              className={`font-serif text-lg text-[#34291F] sm:text-xl ${
                khmer ? 'font-khmer leading-relaxed' : ''
              }`}
            >
              {t.qrTitle}
            </h4>
          </div>

          <div className="mx-auto mt-5 max-w-[210px] border border-[#D5B77A] bg-white p-3">
            {!qrError && cfg.qrImage ? (
              <img
                src={cfg.qrImage}
                alt={t.qrAlt}
                className="aspect-square w-full object-contain"
                onError={() => setQrError(true)}
              />
            ) : (
              <div className="flex aspect-square flex-col items-center justify-center gap-3 bg-[#F8F4EC] p-4 text-center text-[#8C6B43]">
                <QrCode className="h-14 w-14" strokeWidth={1} />
                <p className={`text-xs leading-relaxed ${khmer ? 'font-khmer' : ''}`}>{t.qrMissing}</p>
              </div>
            )}
          </div>

          <dl className="mx-auto mt-5 max-w-sm space-y-3 text-left">
            <div className="border-b border-[#D5B77A]/40 pb-2.5">
              <dt className={labelClass}>{t.bankLabel}</dt>
              <dd className="text-base text-[#34291F]">{cfg.bankName || t.bankFallback}</dd>
            </div>
            {cfg.accountName && (
              <div className="border-b border-[#D5B77A]/40 pb-2.5">
                <dt className={labelClass}>{t.accountNameLabel}</dt>
                <dd className="break-words text-base text-[#34291F]">{cfg.accountName}</dd>
              </div>
            )}
            {cfg.accountNumber && (
              <div className="border-b border-[#D5B77A]/40 pb-2.5">
                <dt className={labelClass}>{t.accountNumberLabel}</dt>
                <dd className="flex flex-wrap items-center justify-between gap-2">
                  <span className="break-all text-base text-[#34291F]">{cfg.accountNumber}</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex items-center gap-1.5 text-xs text-[#8C6B43] transition-colors hover:text-[#34291F] ${
                      khmer ? 'font-khmer' : ''
                    }`}
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? t.copied : t.copy}
                  </button>
                </dd>
              </div>
            )}
          </dl>

          <div className="mx-auto mt-5 max-w-sm">
            <p className={labelClass}>{t.stepsTitle}</p>
            <ol className="space-y-2.5">
              {t.steps.map((step, index) => (
                <li key={index} className="flex items-start gap-2.5 text-[13px] text-[#34291F]/80">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#D5B77A] font-serif text-[11px] text-[#8C6B43]">
                    {index + 1}
                  </span>
                  <span className={bodyText}>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* RIGHT: Remote gift form / thank-you */}
        <div className="relative border border-[#D5B77A] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-3">
          <KbachCornerOrnament className="absolute left-2 top-2 h-10 w-10 text-[#D5B77A]" />
          <KbachCornerOrnament className="absolute right-2 top-2 h-10 w-10 rotate-90 text-[#D5B77A]" />
          <KbachCornerOrnament className="absolute bottom-2 left-2 h-10 w-10 -rotate-90 text-[#D5B77A]" />
          <KbachCornerOrnament className="absolute bottom-2 right-2 h-10 w-10 rotate-180 text-[#D5B77A]" />

          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-6 text-center"
            >
              <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-[#8C6B43]" />
              <h4 className="mb-2 font-khmer text-2xl leading-relaxed text-[#34291F] sm:text-3xl">
                {t.successTitleKh}
              </h4>
              <p className="mb-5 font-serif text-xl text-[#34291F]">{t.successTitleEn}</p>
              <p className="mb-3 font-khmer text-sm leading-loose text-[#34291F]/80">{t.successBodyKh}</p>
              <p className="mb-6 text-sm leading-relaxed text-[#34291F]/80">{t.successBodyEn}</p>

              <div className="mx-auto mb-6 max-w-sm space-y-2 border border-[#D5B77A]/70 bg-[#F8F4EC]/60 p-4 text-left text-sm">
                <p>
                  <strong className="text-[#8C6B43]">{t.fullName}:</strong> {submitted.guestName}
                </p>
                <p>
                  <strong className="text-[#8C6B43]">{t.amount}:</strong>{' '}
                  {formatGiftAmount(submitted.amount, submitted.currency)}
                </p>
                <div className="flex items-start gap-2 text-[#8C6B43]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <span className="block">{t.statusNote}</span>
                    <span className="block font-khmer text-xs leading-relaxed">{t.statusNoteKh}</span>
                  </span>
                </div>
              </div>

              <div className="mb-6 flex flex-col items-center gap-2 text-[#8C6B43]">
                <Heart className="h-5 w-5" fill="currentColor" />
              </div>

              <button
                type="button"
                onClick={() => setSubmitted(null)}
                className={`border border-[#34291F] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#34291F] transition-colors hover:bg-[#34291F] hover:text-[#F8F4EC] ${
                  khmer ? 'font-khmer tracking-normal text-sm' : ''
                }`}
              >
                {t.another}
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="relative space-y-5">
              <div className="text-center">
                <h4
                  className={`font-serif text-lg text-[#34291F] sm:text-2xl ${
                    khmer ? 'font-khmer leading-relaxed' : ''
                  }`}
                >
                  {t.formTitle}
                </h4>
                <p className={`text-sm text-[#34291F]/70 ${bodyText}`}>{t.formSubtitle}</p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <label htmlFor="gift-name" className={labelClass}>
                    {t.fullName} *
                  </label>
                  <input
                    id="gift-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={form.fullName}
                    onChange={(e) => setField('fullName', e.target.value)}
                    placeholder={t.fullNamePlaceholder}
                    aria-invalid={errors.fullName ? 'true' : 'false'}
                    className={fieldClass(Boolean(errors.fullName), khmer ? 'font-khmer' : '')}
                  />
                  {errors.fullName && (
                    <p role="alert" className={errorClass}>
                      {errors.fullName}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="gift-phone" className={labelClass}>
                    {t.phone} <span className={optionalClass}>({t.optional})</span>
                  </label>
                  <input
                    id="gift-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={30}
                    value={form.phone}
                    onChange={(e) => setField('phone', e.target.value)}
                    placeholder={t.phonePlaceholder}
                    aria-invalid={errors.phone ? 'true' : 'false'}
                    className={fieldClass(Boolean(errors.phone), khmer ? 'font-khmer' : '')}
                  />
                  {errors.phone && (
                    <p role="alert" className={errorClass}>
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
                <div>
                  <label htmlFor="gift-amount" className={labelClass}>
                    {t.amount} *
                  </label>
                  <input
                    id="gift-amount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step={form.currency === 'KHR' ? '1' : '0.01'}
                    value={form.amount}
                    onChange={(e) => setField('amount', e.target.value)}
                    placeholder={t.amountPlaceholder}
                    aria-invalid={errors.amount ? 'true' : 'false'}
                    className={fieldClass(Boolean(errors.amount))}
                  />
                  {errors.amount && (
                    <p role="alert" className={errorClass}>
                      {errors.amount}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="gift-currency" className={labelClass}>
                    {t.currency}
                  </label>
                  <select
                    id="gift-currency"
                    value={form.currency}
                    onChange={(e) => setField('currency', e.target.value)}
                    className={fieldClass(false)}
                  >
                    <option value="USD">USD — $</option>
                    <option value="KHR">KHR — ៛</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="gift-message" className={labelClass}>
                  {t.message} <span className={optionalClass}>({t.optional})</span>
                </label>
                <textarea
                  id="gift-message"
                  rows={4}
                  maxLength={1000}
                  value={form.message}
                  onChange={(e) => setField('message', e.target.value)}
                  placeholder={t.messagePlaceholder}
                  className={fieldClass(false, khmer ? 'font-khmer' : '')}
                />
              </div>

              <div>
                <label htmlFor="gift-receipt" className={labelClass}>
                  {t.receipt} <span className={optionalClass}>({t.optional})</span>
                </label>
                <input
                  id="gift-receipt"
                  ref={receiptInputRef}
                  type="file"
                  accept={RECEIPT_ACCEPT}
                  className="hidden"
                  onChange={handleReceiptChange}
                />
                {receiptPreview && receiptFile ? (
                  <div className="flex items-start gap-4 border border-[#D5B77A]/70 bg-[#F8F4EC]/60 p-3">
                    <img
                      src={receiptPreview}
                      alt={t.receipt}
                      className="h-24 w-24 shrink-0 border border-[#D5B77A]/60 bg-white object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[#34291F]">{receiptFile.name}</p>
                      <p className="text-xs text-[#34291F]/60">{formatFileSize(receiptFile.size)}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => receiptInputRef.current && receiptInputRef.current.click()}
                          className={`inline-flex items-center gap-1.5 border border-[#D5B77A] px-3 py-1.5 text-xs uppercase tracking-wider text-[#34291F] hover:bg-[#F1E9DA] ${
                            khmer ? 'font-khmer tracking-normal' : ''
                          }`}
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          {t.receiptChange}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptFile(null)}
                          className={`inline-flex items-center gap-1.5 border border-red-300 px-3 py-1.5 text-xs uppercase tracking-wider text-[#8C2F2F] hover:bg-red-50 ${
                            khmer ? 'font-khmer tracking-normal' : ''
                          }`}
                        >
                          <X className="h-3.5 w-3.5" />
                          {t.receiptRemove}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => receiptInputRef.current && receiptInputRef.current.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 border border-dashed border-[#D5B77A] bg-[#F8F4EC]/60 px-4 py-6 text-center transition-colors hover:bg-[#F1E9DA]"
                  >
                    <ImagePlus className="h-6 w-6 text-[#8C6B43]" />
                    <span className={`text-sm text-[#34291F] ${khmer ? 'font-khmer' : ''}`}>
                      {t.receiptChoose}
                    </span>
                    <span className={`text-xs text-[#34291F]/60 ${khmer ? 'font-khmer' : ''}`}>
                      {t.receiptHint}
                    </span>
                  </button>
                )}
                {receiptError && (
                  <p role="alert" className={errorClass}>
                    {receiptError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="gift-attend"
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    form.attend
                      ? 'border-[#8C6B43] bg-[#F1E9DA]/60'
                      : errors.attend
                      ? 'border-red-600 bg-[#F8F4EC]/60'
                      : 'border-[#D5B77A]/70 bg-[#F8F4EC]/60'
                  }`}
                >
                  <input
                    id="gift-attend"
                    type="checkbox"
                    checked={form.attend}
                    onChange={(e) => setField('attend', e.target.checked)}
                    aria-invalid={errors.attend ? 'true' : 'false'}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#8C6B43]"
                  />
                  <span className="min-w-0">
                    <span className={`block text-sm text-[#34291F] ${bodyText}`}>{t.attendLabel}</span>
                    <span className={`mt-1 block text-xs text-[#34291F]/60 ${bodyText}`}>
                      {t.attendHint}
                    </span>
                  </span>
                </label>
                {errors.attend && (
                  <p role="alert" className={errorClass}>
                    {errors.attend}
                  </p>
                )}
              </div>

              {submitError && (
                <div
                  role="alert"
                  className={`flex items-start gap-2 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800 ${
                    khmer ? 'font-khmer leading-relaxed' : ''
                  }`}
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{submitError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full inline-flex items-center justify-center gap-2 bg-[#34291F] text-[#F8F4EC] border border-[#D5B77A] py-4 text-xs sm:text-sm tracking-[0.22em] uppercase hover:bg-[#8C6B43] transition-colors font-medium disabled:opacity-60 ${
                  khmer ? 'font-khmer tracking-normal' : ''
                }`}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Gift className="h-4 w-4 text-[#D5B77A]" />
                )}
                {submitting ? t.sending : t.submit}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Back button — collapses the gift panel and returns to the attendance selection */}
      <div className="mt-7 text-center">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center justify-center gap-2 border border-[#34291F] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#34291F] transition-colors hover:bg-[#34291F] hover:text-[#F8F4EC] ${
            khmer ? 'font-khmer tracking-normal text-sm' : ''
          }`}
        >
          <ArrowLeft className="h-4 w-4" />
          {t.back}
        </button>
      </div>
    </div>
  );
};

export default WeddingGiftForm;
