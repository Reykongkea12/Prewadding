import React, { useRef, useState } from 'react';
import { Camera, Eye, Loader2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';

import PageHeader from '../../components/admin/PageHeader';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import Toast, { useToast } from '../../components/admin/Toast';
import { isFirebaseConfigured } from '../../lib/firebase';
import {
  getEditableConfig,
  getDefaultConfig,
  saveSiteConfig,
  resetSiteConfig,
  uploadWeddingImage,
  usingFirebaseStorage,
} from '../../services/siteConfig';

const inputClass =
  'w-full border border-[#D5B77A]/70 bg-white px-3 py-2.5 text-sm text-[#34291F] focus:border-[#8C6B43] focus:outline-none';
const labelClass = 'mb-1 block text-[11px] uppercase tracking-[0.18em] text-[#8C6B43]';
const cardClass = 'border border-[#D5B77A]/60 bg-white p-6';
const btnClass =
  'inline-flex items-center gap-2 border border-[#D5B77A] bg-[#34291F] px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#F8F4EC] hover:bg-[#8C6B43] disabled:opacity-60';

function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

function ImageField({ label, value, onChange, folder = 'photos', square = false, showToast }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadWeddingImage(file, folder);
      onChange(url);
      showToast('Image uploaded — remember to press Save below.');
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className={labelClass}>{label}</span>
      {value ? (
        <img
          src={value}
          alt=""
          className={`mb-2 w-full border border-[#D5B77A]/60 object-cover ${square ? 'aspect-square object-contain bg-white' : 'h-40'}`}
        />
      ) : null}
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="/images/your-photo.png or https://…"
        className={inputClass}
      />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current && fileRef.current.click()}
        className="mt-2 inline-flex items-center gap-2 border border-[#D5B77A] px-4 py-2 text-xs uppercase tracking-[0.15em] hover:bg-[#F1E9DA] disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        {busy ? 'Uploading…' : 'Upload new image'}
      </button>
    </div>
  );
}

export default function WeddingContent() {
  const { toast, show } = useToast();
  const [form, setForm] = useState(() => getEditableConfig());
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const setTop = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setGroup = (group, key, value) =>
    setForm((f) => ({ ...f, [group]: { ...f[group], [key]: value } }));
  const setItem = (listKey, index, patch) =>
    setForm((f) => ({
      ...f,
      [listKey]: f[listKey].map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  const removeItem = (listKey, index) =>
    setForm((f) => ({ ...f, [listKey]: f[listKey].filter((_, i) => i !== index) }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.weddingDateISO || Number.isNaN(new Date(form.weddingDateISO).getTime())) {
      show('Please choose a valid wedding date and time.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveSiteConfig(form);
      show(
        isFirebaseConfigured
          ? 'Saved permanently to Firebase. Everyone will see the changes.'
          : 'Firebase is not configured — add real Firebase keys so changes save for all devices.'
      );
    } catch (err) {
      show(err.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      await resetSiteConfig();
      setForm(getDefaultConfig());
      show('Wedding content reset to the original built-in text and photos.');
    } catch (err) {
      show(err.message || 'Reset failed.', 'error');
    } finally {
      setConfirmReset(false);
    }
  };

  const previewLinks = [
    { href: '/', label: 'Preview home page · មើលទំព័រដើម' },
    { href: '/#gallery', label: 'Preview gallery · មើលរូបភាព' },
    { href: '/#details', label: 'Preview details · មើលព័ត៌មានលម្អិត' },
    { href: '/#location', label: 'Preview location · មើលទីតាំង' },
  ];

  return (
    <>
      <PageHeader
        title="Wedding Content"
        subtitle="ឈ្មោះគូស្វាមីភរិយា · កាលបរិច្ឆេទ · ទីតាំង · ABA / QR · រូបថត — បន្ទាប់មកចុច Save"
      />

      <div className="mb-6 border border-[#D5B77A] bg-[#F1E4C3] px-5 py-3 text-xs leading-relaxed text-[#5A4524] sm:text-sm">
        {usingFirebaseStorage() ? (
          <p>
            <strong>Permanent saving is ON (Firebase).</strong> Uploaded photos go to Firebase
            Storage and edits to Firestore â€” every guest sees your changes on any device.
          </p>
        ) : (
          <p>
            <strong>Firebase not connected yet.</strong> Add the Firebase keys in Vercel â†’ Settings
            â†’ Environment Variables (see DEPLOY_VERCEL_KHMER.md) so changes are saved in Firestore
            for all devices.
          </p>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Couple names */}
        <section className={cardClass}>
          <h2 className="mb-4 font-serif text-lg">Couple names · ឈ្មោះកូនកំលោះ និងកូនក្រមុំ</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Groom name (English)">
              <input className={inputClass} value={form.groom.en} onChange={(e) => setGroup('groom', 'en', e.target.value)} />
            </Field>
            <Field label="Groom name (Khmer)">
              <input className={`${inputClass} font-khmer`} value={form.groom.kh} onChange={(e) => setGroup('groom', 'kh', e.target.value)} />
            </Field>
            <Field label="Bride name (English)">
              <input className={inputClass} value={form.bride.en} onChange={(e) => setGroup('bride', 'en', e.target.value)} />
            </Field>
            <Field label="Bride name (Khmer)">
              <input className={`${inputClass} font-khmer`} value={form.bride.kh} onChange={(e) => setGroup('bride', 'kh', e.target.value)} />
            </Field>
            <Field label="Monogram — first initial">
              <input className={inputClass} maxLength={3} value={form.monogram.firstInitial} onChange={(e) => setGroup('monogram', 'firstInitial', e.target.value)} />
            </Field>
            <Field label="Monogram — second initial">
              <input className={inputClass} maxLength={3} value={form.monogram.secondInitial} onChange={(e) => setGroup('monogram', 'secondInitial', e.target.value)} />
            </Field>
            <Field label="Hero subtitle (English)">
              <input className={inputClass} value={form.heroSubtitle.en} onChange={(e) => setGroup('heroSubtitle', 'en', e.target.value)} />
            </Field>
            <Field label="Hero subtitle (Khmer)">
              <input className={`${inputClass} font-khmer`} value={form.heroSubtitle.kh} onChange={(e) => setGroup('heroSubtitle', 'kh', e.target.value)} />
            </Field>
          </div>
        </section>

        {/* Date, time & music */}
        <section className={cardClass}>
          <h2 className="mb-4 font-serif text-lg">Wedding date & time · ថ្ងៃ និងម៉ោងអាពាហ៍ពិពាហ៍</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Wedding date & time (countdown)">
              <input
                type="datetime-local"
                className={inputClass}
                value={String(form.weddingDateISO || '').slice(0, 16)}
                onChange={(e) => {
                  const v = e.target.value;
                  setTop('weddingDateISO', v ? (v.length === 16 ? `${v}:00+07:00` : v) : v);
                }}
              />
            </Field>
            <Field label="Music — YouTube video ID">
              <input className={inputClass} value={form.musicUrl} onChange={(e) => setTop('musicUrl', e.target.value)} placeholder="e.g. KW-vH_qfL-k" />
            </Field>
            <Field label="Displayed date (English)">
              <input className={inputClass} value={form.weddingDateDisplay.en} onChange={(e) => setGroup('weddingDateDisplay', 'en', e.target.value)} />
            </Field>
            <Field label="Displayed date (Khmer)">
              <input className={`${inputClass} font-khmer`} value={form.weddingDateDisplay.kh} onChange={(e) => setGroup('weddingDateDisplay', 'kh', e.target.value)} />
            </Field>
            <Field label="Music title (English)">
              <input className={inputClass} value={form.musicTitle.en} onChange={(e) => setGroup('musicTitle', 'en', e.target.value)} />
            </Field>
            <Field label="Music title (Khmer)">
              <input className={`${inputClass} font-khmer`} value={form.musicTitle.kh} onChange={(e) => setGroup('musicTitle', 'kh', e.target.value)} />
            </Field>
          </div>
        </section>

        {/* Venue */}
        <section className={cardClass}>
          <h2 className="mb-4 font-serif text-lg">Location · ទីតាំងអាពាហ៍ពិពាហ៍</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Venue name (English)">
              <input className={inputClass} value={form.venue.nameEn} onChange={(e) => setGroup('venue', 'nameEn', e.target.value)} />
            </Field>
            <Field label="Venue name (Khmer)">
              <input className={`${inputClass} font-khmer`} value={form.venue.nameKh} onChange={(e) => setGroup('venue', 'nameKh', e.target.value)} />
            </Field>
            <Field label="Address (English)">
              <input className={inputClass} value={form.venue.addressEn} onChange={(e) => setGroup('venue', 'addressEn', e.target.value)} />
            </Field>
            <Field label="Address (Khmer)">
              <input className={`${inputClass} font-khmer`} value={form.venue.addressKh} onChange={(e) => setGroup('venue', 'addressKh', e.target.value)} />
            </Field>
            <Field label="Google Maps link">
              <input className={inputClass} value={form.venue.googleMapsUrl} onChange={(e) => setGroup('venue', 'googleMapsUrl', e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude">
                <input type="number" step="any" className={inputClass} value={form.venue.latitude ?? ''} onChange={(e) => setGroup('venue', 'latitude', Number(e.target.value))} />
              </Field>
              <Field label="Longitude">
                <input type="number" step="any" className={inputClass} value={form.venue.longitude ?? ''} onChange={(e) => setGroup('venue', 'longitude', Number(e.target.value))} />
              </Field>
            </div>
          </div>
        </section>

        {/* ABA / QR gift */}
        <section className={cardClass}>
          <h2 className="mb-1 font-serif text-lg">ABA Pay & QR gift · ការទូទាត់ ABA និង QR</h2>
          <p className="mb-4 text-sm text-[#34291F]/70">
            Shown in the public “Wedding Gift” section and to a guest who declines the RSVP. Leave the
            account number empty to hide that row.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Account name">
              <input className={inputClass} value={form.gift.accountName} onChange={(e) => setGroup('gift', 'accountName', e.target.value)} />
            </Field>
            <Field label="Bank name">
              <input className={inputClass} value={form.gift.bankName} onChange={(e) => setGroup('gift', 'bankName', e.target.value)} />
            </Field>
            <Field label="Account number">
              <input className={inputClass} value={form.gift.accountNumber} onChange={(e) => setGroup('gift', 'accountNumber', e.target.value)} placeholder="000 123 456" />
            </Field>
            <Field label="ABA Pay link (optional)">
              <input className={inputClass} value={form.gift.abaPayLink} onChange={(e) => setGroup('gift', 'abaPayLink', e.target.value)} placeholder="https://…" />
            </Field>
            <div className="sm:col-span-2 max-w-sm">
              <ImageField
                label="KHQR image · រូបភាព QR"
                value={form.gift.qrImage}
                folder="qr"
                square
                showToast={show}
                onChange={(url) => setGroup('gift', 'qrImage', url)}
              />
            </div>
          </div>
        </section>

        {/* Hero photo */}
        <section className={cardClass}>
          <h2 className="mb-4 font-serif text-lg">Main photo (hero) · រូបភាពធំនៅទំព័រដើម</h2>
          <ImageField label="Hero image" value={form.heroImage} folder="hero" showToast={show} onChange={(url) => setTop('heroImage', url)} />
        </section>

        {/* Gallery */}
        <section className={cardClass}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-lg">Wedding gallery · រូបភាពក្នុង Gallery</h2>
            <button
              type="button"
              className="inline-flex items-center gap-2 border border-[#D5B77A] px-4 py-2 text-xs uppercase tracking-[0.15em] hover:bg-[#F1E9DA]"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  gallery: [
                    ...f.gallery,
                    { id: Date.now(), category: 'angkor', titleEn: 'New photo', titleKh: 'រូបភាពថ្មី', url: '', aspect: 'tall' },
                  ],
                }))
              }
            >
              <Plus className="h-4 w-4" /> Add photo
            </button>
          </div>
          <div className="space-y-6">
            {form.gallery.map((photo, i) => (
              <div key={photo.id ?? i} className="border border-[#D5B77A]/50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#8C6B43]">Photo {i + 1}</p>
                  <button type="button" onClick={() => removeItem('gallery', i)} className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
                <ImageField label="Photo" value={photo.url} folder="gallery" showToast={show} onChange={(url) => setItem('gallery', i, { url })} />
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Field label="Category (filter)">
                    <select className={inputClass} value={photo.category} onChange={(e) => setItem('gallery', i, { category: e.target.value })}>
                      <option value="angkor">Angkor</option>
                      <option value="silk">Silk</option>
                      <option value="courtyard">Courtyard</option>
                    </select>
                  </Field>
                  <Field label="Title (English)">
                    <input className={inputClass} value={photo.titleEn} onChange={(e) => setItem('gallery', i, { titleEn: e.target.value })} />
                  </Field>
                  <Field label="Title (Khmer)">
                    <input className={`${inputClass} font-khmer`} value={photo.titleKh} onChange={(e) => setItem('gallery', i, { titleKh: e.target.value })} />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Love story */}
        <section className={cardClass}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-lg">Love story · រឿងស្នេហ៍</h2>
            <button
              type="button"
              className="inline-flex items-center gap-2 border border-[#D5B77A] px-4 py-2 text-xs uppercase tracking-[0.15em] hover:bg-[#F1E9DA]"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  story: [
                    ...f.story,
                    { id: `story-${Date.now()}`, dateEn: '', dateKh: '', titleEn: '', titleKh: '', descEn: '', descKh: '', image: '' },
                  ],
                }))
              }
            >
              <Plus className="h-4 w-4" /> Add milestone
            </button>
          </div>
          <div className="space-y-6">
            {form.story.map((s, i) => (
              <div key={s.id ?? i} className="border border-[#D5B77A]/50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#8C6B43]">Milestone {i + 1}</p>
                  <button type="button" onClick={() => removeItem('story', i)} className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
                <ImageField label="Photo" value={s.image} folder="story" showToast={show} onChange={(url) => setItem('story', i, { image: url })} />
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Date (English)"><input className={inputClass} value={s.dateEn} onChange={(e) => setItem('story', i, { dateEn: e.target.value })} /></Field>
                  <Field label="Date (Khmer)"><input className={`${inputClass} font-khmer`} value={s.dateKh} onChange={(e) => setItem('story', i, { dateKh: e.target.value })} /></Field>
                  <Field label="Title (English)"><input className={inputClass} value={s.titleEn} onChange={(e) => setItem('story', i, { titleEn: e.target.value })} /></Field>
                  <Field label="Title (Khmer)"><input className={`${inputClass} font-khmer`} value={s.titleKh} onChange={(e) => setItem('story', i, { titleKh: e.target.value })} /></Field>
                  <Field label="Description (English)"><textarea rows={3} className={inputClass} value={s.descEn} onChange={(e) => setItem('story', i, { descEn: e.target.value })} /></Field>
                  <Field label="Description (Khmer)"><textarea rows={3} className={`${inputClass} font-khmer`} value={s.descKh} onChange={(e) => setItem('story', i, { descKh: e.target.value })} /></Field>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Schedule */}
        <section className={cardClass}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-lg">Wedding day schedule · កម្មវិធីថ្ងៃអាពាហ៍ពិពាហ៍</h2>
            <button
              type="button"
              className="inline-flex items-center gap-2 border border-[#D5B77A] px-4 py-2 text-xs uppercase tracking-[0.15em] hover:bg-[#F1E9DA]"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  schedule: [...f.schedule, { timeEn: '', timeKh: '', titleEn: '', titleKh: '', descEn: '', descKh: '' }],
                }))
              }
            >
              <Plus className="h-4 w-4" /> Add item
            </button>
          </div>
          <div className="space-y-6">
            {form.schedule.map((ev, i) => (
              <div key={i} className="border border-[#D5B77A]/50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#8C6B43]">Item {i + 1}</p>
                  <button type="button" onClick={() => removeItem('schedule', i)} className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Time (English)"><input className={inputClass} value={ev.timeEn} onChange={(e) => setItem('schedule', i, { timeEn: e.target.value })} /></Field>
                  <Field label="Time (Khmer)"><input className={`${inputClass} font-khmer`} value={ev.timeKh} onChange={(e) => setItem('schedule', i, { timeKh: e.target.value })} /></Field>
                  <Field label="Title (English)"><input className={inputClass} value={ev.titleEn} onChange={(e) => setItem('schedule', i, { titleEn: e.target.value })} /></Field>
                  <Field label="Title (Khmer)"><input className={`${inputClass} font-khmer`} value={ev.titleKh} onChange={(e) => setItem('schedule', i, { titleKh: e.target.value })} /></Field>
                  <Field label="Description (English)"><textarea rows={2} className={inputClass} value={ev.descEn} onChange={(e) => setItem('schedule', i, { descEn: e.target.value })} /></Field>
                  <Field label="Description (Khmer)"><textarea rows={2} className={`${inputClass} font-khmer`} value={ev.descKh} onChange={(e) => setItem('schedule', i, { descKh: e.target.value })} /></Field>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Save / preview / reset */}
        <section className={`${cardClass} admin-bottom-nav-above sticky bottom-4 z-10 shadow-lg`}>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving} className={btnClass}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving…' : 'Save changes · រក្សាទុក'}
            </button>
            {previewLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-[#D5B77A] px-4 py-2.5 text-xs uppercase tracking-[0.15em] hover:bg-[#F1E9DA]"
              >
                <Eye className="h-4 w-4" /> {l.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="ml-auto inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.15em] text-[#8C2F2F] hover:underline"
            >
              <RotateCcw className="h-4 w-4" /> Reset to original
            </button>
          </div>
          <p className="mt-3 text-xs text-[#34291F]/60">
            Tip: after pressing Save, open a Preview link in a new tab to see the updated public website.
          </p>
        </section>
      </form>

      <ConfirmDialog
        open={confirmReset}
        title="Reset wedding content?"
        message="All Admin edits will be removed and the website will go back to the original names, photos and text in src/data/coupleConfig.js. This cannot be undone."
        confirmLabel="Reset all"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
      <Toast toast={toast} />
    </>
  );
}
