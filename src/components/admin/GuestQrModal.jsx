import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { X, Copy, Check, ExternalLink, Download, RefreshCw } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { KhmerLotusMotif } from '../ornaments/KhmerOrnaments';
import { buildInvitationLink, copyText } from '../../lib/utils';

const KHMER_RE = /[\u1780-\u17FF]/;

function fitFontSize(ctx, text, maxWidth, startSize, fontForSize) {
  let size = startSize;
  ctx.font = fontForSize(size);
  while (ctx.measureText(text).width > maxWidth && size > 18) {
    size -= 2;
    ctx.font = fontForSize(size);
  }
  return size;
}

/**
 * QR code preview + PNG download for one guest's personal invitation link.
 * The downloadable PNG is a branded Khmer Royal Wedding card rendered on a
 * canvas (couple names, guest name, wedding date, QR code, link).
 */
export default function GuestQrModal({ guest, onClose, onNotify }) {
  const qrRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [qrKey, setQrKey] = useState(0);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setCopied(false);
    setQrKey(0);
  }, [guest?.id]);

  if (!guest) return null;

  const link = buildInvitationLink(guest.invitationId);
  const coupleEn = `${COUPLE_CONFIG.groom.en} & ${COUPLE_CONFIG.bride.en}`;
  const coupleKh = `${COUPLE_CONFIG.groom.kh} និង ${COUPLE_CONFIG.bride.kh}`;
  const dateEn = COUPLE_CONFIG.weddingDateDisplay.en;
  const dateKh = COUPLE_CONFIG.weddingDateDisplay.kh;

  const handleCopy = async () => {
    const ok = await copyText(link);
    if (ok) {
      setCopied(true);
      onNotify?.(`Invitation link copied for ${guest.name}`);
      setTimeout(() => setCopied(false), 2000);
    } else {
      onNotify?.('Could not copy the link', 'error');
    }
  };

  const handleOpen = () => {
    window.open(link, '_blank', 'noopener,noreferrer');
  };

  const handleRegenerate = () => {
    setQrKey((k) => k + 1);
    onNotify?.('QR code regenerated');
  };

  const handleDownload = async () => {
    const qrCanvas = qrRef.current;
    if (!qrCanvas || downloading) return;
    setDownloading(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const W = 1080;
      const H = 1400;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // Ivory card + dark header band + double gold border
      ctx.fillStyle = '#F8F4EC';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#261D16';
      ctx.fillRect(0, 0, W, 252);
      ctx.strokeStyle = '#D5B77A';
      ctx.lineWidth = 6;
      ctx.strokeRect(26, 26, W - 52, H - 52);
      ctx.strokeStyle = '#8C6B43';
      ctx.lineWidth = 2;
      ctx.strokeRect(46, 46, W - 92, H - 92);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Couple names in the header band
      ctx.fillStyle = '#E8D5AA';
      fitFontSize(ctx, coupleEn.toUpperCase(), W - 200, 50, (s) => `600 ${s}px "Playfair Display","Noto Serif Khmer",serif`);
      ctx.fillText(coupleEn.toUpperCase(), W / 2, 108);
      ctx.fillStyle = '#D5B77A';
      fitFontSize(ctx, coupleKh, W - 200, 44, (s) => `500 ${s}px "Noto Serif Khmer",serif`);
      ctx.fillText(coupleKh, W / 2, 182);
      ctx.fillStyle = '#D5B77A';
      ctx.fillRect(W / 2 - 120, 220, 240, 2);

      // Invitation wording + guest name
      ctx.fillStyle = '#8C6B43';
      ctx.font = 'italic 500 44px "Playfair Display","Noto Serif Khmer",serif';
      ctx.fillText("You're Invited", W / 2, 326);
      ctx.fillStyle = '#261D16';
      fitFontSize(ctx, guest.name, W - 220, 66, (s) => `600 ${s}px "Noto Serif Khmer","Playfair Display",serif`);
      ctx.fillText(guest.name, W / 2, 408);

      // Wedding date (English, then Khmer)
      try { ctx.letterSpacing = '6px'; } catch { /* older canvas */ }
      ctx.fillStyle = '#34291F';
      fitFontSize(ctx, dateEn.toUpperCase(), W - 220, 40, (s) => `600 ${s}px "Inter",sans-serif`);
      ctx.fillText(dateEn.toUpperCase(), W / 2, 484);
      try { ctx.letterSpacing = '0px'; } catch { /* older canvas */ }
      ctx.fillStyle = '#8C6B43';
      fitFontSize(ctx, dateKh, W - 220, 40, (s) => `500 ${s}px "Noto Serif Khmer",serif`);
      ctx.fillText(dateKh, W / 2, 540);

      // QR code in a clean white square with a gold frame
      const qrBox = 580;
      const qrX = (W - qrBox) / 2;
      const qrY = 596;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrX, qrY, qrBox, qrBox);
      ctx.strokeStyle = '#D5B77A';
      ctx.lineWidth = 5;
      ctx.strokeRect(qrX, qrY, qrBox, qrBox);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qrCanvas, qrX + 40, qrY + 40, qrBox - 80, qrBox - 80);
      ctx.imageSmoothingEnabled = true;

      // Invitation link + footer line
      ctx.fillStyle = '#8C6B43';
      fitFontSize(ctx, link, W - 180, 34, (s) => `500 ${s}px "Inter",sans-serif`);
      ctx.fillText(link, W / 2, 1246);
      ctx.font = 'italic 500 38px "Playfair Display","Noto Serif Khmer",serif';
      ctx.fillStyle = '#8C6B43';
      ctx.fillText('Scan to open your invitation', W / 2, 1316);

      await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (!blob) { reject(new Error('Could not create the QR image.')); return; }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `wedding-invitation-qr-${guest.invitationId}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          resolve();
        }, 'image/png');
      });
      onNotify?.(`QR code downloaded for ${guest.name}`);
    } catch (err) {
      console.error(err);
      onNotify?.(err.message || 'Could not download the QR code', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const iconBtn =
    'flex h-10 w-10 shrink-0 items-center justify-center border border-[#D5B77A]/70 text-[#8C6B43] transition-colors hover:bg-[#F1E4C3]';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-[#34291F]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`QR code for ${guest.name}`}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative my-auto w-full max-w-md border border-[#D5B77A] bg-[#F8F4EC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close QR code preview"
          className="absolute right-3 top-3 z-10 p-2 text-[#F8F4EC]/80 transition-colors hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header band */}
        <div className="bg-[#261D16] px-6 pb-5 pt-6 text-center">
          <p className="font-serif text-sm uppercase tracking-[0.18em] text-[#E8D5AA]">{coupleEn}</p>
          <p className="mt-1 font-khmer text-sm text-[#D5B77A]">{coupleKh}</p>
          <KhmerLotusMotif className="mx-auto mt-3 h-6 w-10 text-[#D5B77A]/80" />
        </div>

        <div className="px-6 pb-6 pt-5 text-center">
          <p className="font-serif text-sm italic tracking-wide text-[#8C6B43]">You're Invited</p>
          <h3
            className={`mt-1.5 break-words leading-snug text-[#261D16] ${
              KHMER_RE.test(guest.name) ? 'font-khmer text-xl' : 'font-serif text-2xl'
            }`}
          >
            {guest.name}
          </h3>
          {guest.category && (
            <span className="mt-2 inline-block border border-[#D5B77A] bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C6B43]">
              {guest.category}
            </span>
          )}
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#34291F]">{dateEn}</p>
          <p className="mt-1 font-khmer text-sm text-[#8C6B43]">{dateKh}</p>

          {/* QR preview on a clean white background */}
          <div className="mx-auto mt-5 w-fit border-[3px] border-[#D5B77A] bg-white p-3 shadow-[0_10px_30px_rgba(52,41,31,0.18)]">
            <QRCodeCanvas
              key={qrKey}
              ref={qrRef}
              value={link}
              size={512}
              bgColor="#FFFFFF"
              fgColor="#261D16"
              level="M"
              marginSize={2}
              style={{ width: 232, height: 232, display: 'block' }}
            />
          </div>

          {/* Invitation link + copy/open */}
          <div className="mt-5 flex items-stretch gap-2">
            <input
              type="text"
              readOnly
              value={link}
              aria-label="Personal invitation link"
              className="min-w-0 flex-1 border border-[#D5B77A]/70 bg-white px-3 py-2.5 text-xs text-[#34291F]/80 focus:border-[#8C6B43] focus:outline-none"
              onFocus={(e) => e.target.select()}
            />
            <button type="button" onClick={handleCopy} title="Copy invitation link" aria-label="Copy invitation link" className={iconBtn}>
              {copied ? <Check className="h-4 w-4 text-[#1E7B34]" /> : <Copy className="h-4 w-4" />}
            </button>
            <button type="button" onClick={handleOpen} title="Open invitation" aria-label="Open invitation" className={iconBtn}>
              <ExternalLink className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-2 border border-[#D5B77A] bg-[#34291F] px-4 py-3 text-sm text-[#F8F4EC] transition-colors hover:bg-[#8C6B43] disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloading ? 'Preparing…' : 'Download QR PNG'}
            </button>
            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex items-center justify-center gap-2 border border-[#8C6B43] bg-white px-4 py-3 text-sm text-[#34291F] transition-colors hover:bg-[#F1E4C3]"
            >
              <RefreshCw className="h-4 w-4" />
              Regenerate QR
            </button>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#34291F]/60">
            This QR code opens {guest.name}'s personal invitation. It stays valid as long as the invitation link works.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
