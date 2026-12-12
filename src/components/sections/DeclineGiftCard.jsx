import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, Heart, QrCode, Copy, Check, Smartphone } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import { AngkorSilhouetteDivider, KbachCornerOrnament } from '../ornaments/KhmerOrnaments';

/**
 * ABA Pay gift card. RSVPSection shows it only after a guest declines.
 * Settings live in COUPLE_CONFIG.gift (src/data/coupleConfig.js).
 */
const DeclineGiftCard = ({ lang }) => {
  const g = UI_TEXT[lang].gift;
  const cfg = COUPLE_CONFIG.gift;
  const isKh = lang === 'kh';
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState(false);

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

  const labelClass = `text-[11px] tracking-[0.15em] uppercase text-[#8C6B43] ${
    isKh ? 'font-khmer tracking-normal text-xs' : ''
  }`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.2 }}
      className="relative mt-10 bg-[#FFFFFF] border border-[#D5B77A] p-6 sm:p-10 text-center"
    >
      <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute top-2 left-2" />
      <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute top-2 right-2 rotate-90" />
      <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute bottom-2 left-2 -rotate-90" />
      <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute bottom-2 right-2 rotate-180" />

      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#D5B77A] text-[#8C6B43]">
        <Gift className="w-6 h-6" />
      </div>

      <h3
        className={`font-serif text-xl sm:text-2xl text-[#34291F] mb-3 ${
          isKh ? 'font-khmer leading-relaxed' : ''
        }`}
      >
        {g.title}
      </h3>
      <p
        className={`max-w-xl mx-auto text-sm text-[#34291F]/80 leading-relaxed ${
          isKh ? 'font-khmer leading-loose' : ''
        }`}
      >
        {g.body}
      </p>

      <AngkorSilhouetteDivider className="w-56 mx-auto my-6 text-[#D5B77A]" />

      {/* ABA Pay button: opens the ABA app on a phone */}
      {cfg.abaPayLink && (
        <a
          href={cfg.abaPayLink}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center gap-2 bg-[#34291F] text-[#F8F4EC] border border-[#D5B77A] px-7 py-3.5 text-xs sm:text-sm tracking-[0.18em] uppercase hover:bg-[#8C6B43] transition-colors ${
            isKh ? 'font-khmer tracking-normal' : ''
          }`}
        >
          <Smartphone className="w-4 h-4 text-[#D5B77A]" />
          <span>{g.payBtn}</span>
        </a>
      )}

      {/* KHQR */}
      <div className="mt-8">
        <p
          className={`text-xs tracking-[0.15em] uppercase text-[#8C6B43] mb-3 ${
            isKh ? 'font-khmer tracking-normal text-sm' : ''
          }`}
        >
          {g.scan}
        </p>
        <div className="mx-auto max-w-[240px] border border-[#D5B77A] bg-white p-3">
          {!qrError ? (
            <img
              src={cfg.qrImage}
              alt="KHQR"
              className="aspect-square w-full object-contain"
              onError={() => setQrError(true)}
            />
          ) : (
            <div className="flex aspect-square flex-col items-center justify-center gap-3 bg-[#F8F4EC] p-4 text-[#8C6B43]">
              <QrCode className="w-14 h-14" strokeWidth={1} />
              <p className={`text-xs leading-relaxed ${isKh ? 'font-khmer' : ''}`}>{g.qrMissing}</p>
            </div>
          )}
        </div>
      </div>

      {/* Account details */}
      <div className="mt-8 max-w-sm mx-auto space-y-4 text-left">
        <div className="border-b border-[#D5B77A]/40 pb-3">
          <p className={labelClass}>{g.accountName}</p>
          <p className="text-base text-[#34291F]">{cfg.accountName}</p>
        </div>
        <div className="border-b border-[#D5B77A]/40 pb-3">
          <p className={labelClass}>{g.bank}</p>
          <p className="text-base text-[#34291F]">{cfg.bankName}</p>
        </div>

        {cfg.accountNumber && (
          <div className="border-b border-[#D5B77A]/40 pb-3">
            <p className={labelClass}>{g.number}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-base text-[#34291F] break-all">{cfg.accountNumber}</p>
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1.5 text-xs text-[#8C6B43] hover:text-[#34291F] transition-colors ${
                  isKh ? 'font-khmer' : ''
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? g.copied : g.copy}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col items-center gap-2 text-[#8C6B43]">
        <Heart className="w-5 h-5" fill="currentColor" />
        <p className={`text-sm ${isKh ? 'font-khmer' : 'font-serif italic'}`}>{g.thanks}</p>
      </div>
    </motion.div>
  );
};

export default DeclineGiftCard;
