import { COUPLE_CONFIG } from '../data/coupleConfig';

// ---------- Invitation IDs ----------
// Alphanumeric, no look-alike characters (0/O, 1/l/I).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
export const INVITATION_ID_REGEX = /^[A-Za-z0-9]{12}$/;

export function generateInvitationId(length = 12) {
  // Rejection sampling avoids modulo bias.
  const limit = 256 - (256 % ALPHABET.length);
  let out = '';
  while (out.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length * 2));
    for (const b of bytes) {
      if (b < limit && out.length < length) out += ALPHABET[b % ALPHABET.length];
    }
  }
  return out;
}

// ---------- Base URL used in invitation links ----------
const BASE_KEY = 'khmer_wedding_base_url';

export function getBaseUrl() {
  let saved = '';
  try {
    saved = localStorage.getItem(BASE_KEY) || '';
  } catch {
    /* ignore */
  }
  return (saved || window.location.origin).replace(/\/+$/, '');
}

export function setBaseUrl(value) {
  try {
    if (value) localStorage.setItem(BASE_KEY, value.trim());
    else localStorage.removeItem(BASE_KEY);
  } catch {
    /* ignore */
  }
}

export const buildInvitationLink = (invitationId) =>
  `${getBaseUrl()}/invitation/${invitationId}`;

// ---------- Phone / sharing ----------
// Cambodian numbers: 012 345 678 -> 85512345678 (WhatsApp wants country code, digits only).
export function normalizePhone(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('855')) return digits;
  if (digits.startsWith('0')) return `855${digits.slice(1)}`;
  return digits;
}

export function buildShareMessage(name, link) {
  const { groom, bride } = COUPLE_CONFIG;
  const text = `សូមគោរពអញ្ជើញ ${name} ចូលរួមពិធីមង្គលការរបស់ ${groom.kh} & ${bride.kh}\nDear ${name}, you are warmly invited to the wedding of ${groom.en} & ${bride.en}.\n`;
  return { text, full: `${text}${link}` };
}

export const telegramShareUrl = (link, text) =>
  `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;

export const whatsappShareUrl = (phone, fullMessage) => {
  const to = normalizePhone(phone);
  return `https://wa.me/${to}?text=${encodeURIComponent(fullMessage)}`;
};

export const messengerDeepLink = (link) =>
  `fb-messenger://share/?link=${encodeURIComponent(link)}`;

export const isMobileDevice = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

// ---------- Dates ----------
export function formatDateTime(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
