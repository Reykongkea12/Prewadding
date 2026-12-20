import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2 } from 'lucide-react';

import { UI_TEXT } from '../../data/uiText';
import { WishService } from '../../services/guestStorage';
import { KhmerLotusMotif, KbachCornerOrnament } from '../ornaments/KhmerOrnaments';

/** Personal-invitation only: saves the guest's blessing to Firestore under their invitation ID. */
const WishSection = ({ lang, guest }) => {
  const t = UI_TEXT[lang].wishes;
  const [wish, setWish] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    if (!wish.trim()) {
      setError(t.required);
      return;
    }
    setError('');
    setSending(true);
    try {
      await WishService.submit({ guest, wish });
      setSent(true);
      setWish('');
    } catch (err) {
      console.error('Wish failed:', err);
      setError(err?.code === 'wish/already-submitted' ? t.alreadySent : t.failed);
    } finally {
      setSending(false);
    }
  };

  const khmer = lang === 'kh';

  return (
    <section id="wishes" className="py-20 sm:py-28 px-4 sm:px-6 bg-[#F8F4EC] border-t border-[#D5B77A]/30">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <KhmerLotusMotif className="w-12 h-8 mx-auto mb-4 text-[#8C6B43]" />
          <p className={`text-xs tracking-[0.25em] uppercase text-[#8C6B43] mb-2 ${khmer ? 'font-khmer tracking-normal text-sm' : ''}`}>
            {t.eyebrow}
          </p>
          <h2 className={`font-serif text-3xl sm:text-4xl text-[#34291F] mb-3 ${khmer ? 'font-khmer leading-relaxed' : ''}`}>
            {t.title}
          </h2>
          <p className={`text-sm sm:text-base text-[#34291F]/80 ${khmer ? 'font-khmer leading-loose' : ''}`}>
            {t.subtitle}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative bg-[#FFFFFF] border border-[#D5B77A] p-6 sm:p-10 shadow-sm"
        >
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute top-2 left-2" />
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute top-2 right-2 rotate-90" />
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute bottom-2 left-2 -rotate-90" />
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute bottom-2 right-2 rotate-180" />

          {sent ? (
            <div className="text-center py-6">
              <CheckCircle2 className="w-12 h-12 text-[#8C6B43] mx-auto mb-4" />
              <h3 className={`font-serif text-2xl text-[#34291F] mb-2 ${khmer ? 'font-khmer' : ''}`}>{t.successTitle}</h3>
              <p className={`text-sm text-[#34291F]/80 mb-6 ${khmer ? 'font-khmer leading-loose' : ''}`}>{t.successBody}</p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className={`border border-[#34291F] px-6 py-3 text-xs tracking-[0.18em] uppercase text-[#34291F] hover:bg-[#34291F] hover:text-[#F8F4EC] transition-colors ${
                  khmer ? 'font-khmer tracking-normal text-sm' : ''
                }`}
              >
                {t.another}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5 relative">
              <div>
                <label
                  htmlFor="wish-text"
                  className={`block text-xs tracking-[0.15em] uppercase text-[#8C6B43] font-semibold mb-2 ${
                    khmer ? 'font-khmer tracking-normal text-sm' : ''
                  }`}
                >
                  {t.label}
                </label>
                <textarea
                  id="wish-text"
                  rows={5}
                  maxLength={1000}
                  value={wish}
                  onChange={(e) => setWish(e.target.value)}
                  placeholder={t.placeholder}
                  className={`w-full bg-[#F8F4EC]/60 border px-4 py-3 text-sm text-[#34291F] focus:outline-none focus:border-[#8C6B43] ${
                    error ? 'border-red-600' : 'border-[#D5B77A]/70'
                  } ${khmer ? 'font-khmer' : ''}`}
                />
                {error && <p role="alert" className={`mt-1.5 text-xs text-red-700 ${khmer ? 'font-khmer' : ''}`}>{error}</p>}
              </div>

              <button
                type="submit"
                disabled={sending}
                className={`w-full inline-flex items-center justify-center gap-2 bg-[#34291F] text-[#F8F4EC] border border-[#D5B77A] py-4 text-xs sm:text-sm tracking-[0.22em] uppercase hover:bg-[#8C6B43] transition-colors font-medium disabled:opacity-60 ${
                  khmer ? 'font-khmer tracking-normal' : ''
                }`}
              >
                {sending && <Loader2 className="w-4 h-4 animate-spin" />}
                {sending ? t.sending : t.submit}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default WishSection;
