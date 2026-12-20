import { getGuests, getRsvps, getWishes } from './guestStorage';
import { COUPLE_CONFIG } from '../data/coupleConfig';

/* ============================================================================
 * Admin PDF / print reports.
 *
 * Data comes from the Firestore layer (guestStorage.js / firestoreData.js).
 * Reports are rendered as a dedicated print document using a Khmer-compatible
 * web font (Noto Sans Khmer + Noto Serif Khmer) and opened in a new window,
 * where the browser's Print dialog saves a correctly-shaped Khmer PDF
 * (Print → "Save as PDF"). This avoids the broken Khmer shaping that
 * canvas-based PDF libraries produce for complex Khmer script.
 * ========================================================================== */

const COLORS = {
  brownDark: '#261D16',
  brown: '#34291F',
  ivory: '#F8F4EC',
  gold: '#D5B77A',
  goldDark: '#8C6B43',
  goldText: '#E8D5AA',
};

const STATUS_META = {
  confirmed: { label: 'Attending', color: '#1E7B34', bg: '#E3F3E8' },
  declined: { label: 'Not Attending', color: '#B3261E', bg: '#FBE9E7' },
  pending: { label: 'Pending', color: '#5F6368', bg: '#ECEEF1' },
};

export const REPORT_FILTERS = [
  { key: 'all', label: 'All Guests' },
  { key: 'attending', label: 'Attending Only' },
  { key: 'not-attending', label: 'Not Attending Only' },
  { key: 'pending', label: 'Pending Only' },
];

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function getGuestStatus(guest) {
  const status = guest?.rsvp?.attendance || guest?.rsvpStatus || 'pending';
  return status === 'confirmed' || status === 'declined' || status === 'pending' ? status : 'pending';
}

export function filterGuestsByStatus(guests, filter) {
  if (filter === 'attending') return guests.filter((g) => getGuestStatus(g) === 'confirmed');
  if (filter === 'not-attending') return guests.filter((g) => getGuestStatus(g) === 'declined');
  if (filter === 'pending') return guests.filter((g) => getGuestStatus(g) === 'pending');
  return guests;
}

export function getStatusCounts(guests) {
  return {
    total: guests.length,
    attending: guests.filter((g) => getGuestStatus(g) === 'confirmed').length,
    notAttending: guests.filter((g) => getGuestStatus(g) === 'declined').length,
    pending: guests.filter((g) => getGuestStatus(g) === 'pending').length,
  };
}

export function getReportCounts() {
  const guests = getGuests();
  return {
    ...getStatusCounts(guests),
    rsvpSubmitted: guests.filter((g) => g.rsvp).length,
    wishes: getWishes().length,
  };
}

function submittedAtFor(guest, rsvpById) {
  return rsvpById.get(guest.invitationId)?.submittedAt || guest.rsvp?.submittedAt || null;
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const day = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${day} ${time}`;
}

function fmtLongDate(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function statusPill(status) {
  const meta = STATUS_META[status] || STATUS_META.pending;
  return `<span class="pill" style="color:${meta.color};background:${meta.bg};border:1px solid ${meta.color}55">${meta.label}</span>`;
}

function statBox(label, value, color) {
  return `<div class="stat"><div class="stat-value" style="color:${color || COLORS.brownDark}">${value}</div><div class="stat-label">${label}</div></div>`;
}

function buildReportDocument({ docTitle, title, subtitle, headers, rowsHtml, summaryHtml, totalLine }) {
  const generatedAt = new Date();
  const coupleEn = `${COUPLE_CONFIG.groom.en} & ${COUPLE_CONFIG.bride.en}`;
  const coupleKh = `${COUPLE_CONFIG.groom.kh} និង ${COUPLE_CONFIG.bride.kh}`;
  const generatedLong = fmtLongDate(generatedAt);
  const generatedShort = generatedAt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const weddingDate = `${COUPLE_CONFIG.weddingDateDisplay.en} • ${COUPLE_CONFIG.weddingDateDisplay.kh}`;

  const css = `
    * { margin:0; padding:0; box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    html { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    body { background:#241a12; font-family:'Inter','Noto Sans Khmer','Noto Serif Khmer',sans-serif; color:${COLORS.brownDark}; }
    .toolbar { max-width:920px; margin:22px auto 0; padding:0 16px; display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; }
    .toolbar .hint { color:${COLORS.goldText}; font-size:13px; }
    .toolbar button { background:${COLORS.gold}; color:${COLORS.brownDark}; border:1px solid ${COLORS.goldDark}; padding:10px 22px; font-size:14px; font-weight:600; cursor:pointer; letter-spacing:.04em; }
    .toolbar button:hover { background:${COLORS.ivory}; }
    .sheet { max-width:920px; margin:16px auto 40px; background:${COLORS.ivory}; box-shadow:0 24px 60px rgba(0,0,0,.55); padding:44px 48px 36px; }
    .report-header { background:${COLORS.brownDark}; color:${COLORS.ivory}; text-align:center; padding:28px 20px 22px; border-bottom:3px solid ${COLORS.gold}; }
    .report-header .couple-en { font-family:'Playfair Display','Noto Serif Khmer',serif; font-size:15px; letter-spacing:.14em; text-transform:uppercase; color:${COLORS.goldText}; }
    .report-header .couple-kh { font-family:'Noto Serif Khmer',serif; font-size:14px; color:${COLORS.gold}; margin-top:4px; }
    .report-header h1 { font-family:'Playfair Display','Noto Serif Khmer',serif; font-size:30px; font-weight:600; letter-spacing:.06em; margin-top:12px; }
    .report-header .rule { display:flex; align-items:center; justify-content:center; gap:10px; margin:14px auto 0; max-width:340px; }
    .report-header .rule .line { height:1px; flex:1; background:${COLORS.gold}; opacity:.7; }
    .report-header .rule .diamond { width:8px; height:8px; background:${COLORS.gold}; transform:rotate(45deg); }
    .report-header .subtitle { margin-top:10px; font-size:12px; letter-spacing:.22em; text-transform:uppercase; color:${COLORS.goldText}; }
    .report-header .meta { margin-top:8px; font-size:12px; color:rgba(248,244,236,.78); }
    .summary { display:flex; flex-wrap:wrap; gap:12px; margin:22px 0 4px; }
    .stat { flex:1 1 140px; border:1px solid ${COLORS.gold}; background:#FFFFFF; text-align:center; padding:12px 8px 10px; }
    .stat-value { font-family:'Playfair Display','Noto Serif Khmer',serif; font-size:26px; font-weight:600; line-height:1.1; }
    .stat-label { margin-top:4px; font-size:10px; letter-spacing:.16em; text-transform:uppercase; color:${COLORS.goldDark}; font-weight:600; }
    table { width:100%; border-collapse:collapse; margin-top:18px; font-size:13px; }
    thead { display:table-header-group; }
    th { background:${COLORS.brownDark}; color:${COLORS.goldText}; font-family:'Playfair Display','Noto Serif Khmer',serif; font-size:12px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; text-align:left; padding:10px 12px; border-bottom:2px solid ${COLORS.gold}; }
    td { padding:9px 12px; border-bottom:1px solid #E7DCBF; vertical-align:top; word-break:break-word; }
    tbody tr:nth-child(even) { background:#FBF6EA; }
    tbody tr { break-inside:avoid; }
    td.num, th.num { text-align:center; width:44px; }
    td.center, th.center { text-align:center; }
    .pill { display:inline-block; padding:2px 10px; border-radius:999px; font-size:11px; font-weight:700; letter-spacing:.03em; white-space:nowrap; }
    .wish-text { white-space:pre-wrap; line-height:1.55; }
    .empty-row td { text-align:center; color:#8a7a5c; padding:22px 12px; font-style:italic; }
    .total-line { margin-top:20px; background:${COLORS.brownDark}; color:${COLORS.ivory}; border-top:3px solid ${COLORS.gold}; padding:13px 18px; display:flex; justify-content:space-between; font-size:14px; }
    .total-line strong { color:${COLORS.goldText}; font-family:'Playfair Display','Noto Serif Khmer',serif; letter-spacing:.06em; }
    .report-footer { margin-top:16px; text-align:center; font-size:11px; color:${COLORS.goldDark}; line-height:1.7; }
    .report-footer .kh { font-family:'Noto Serif Khmer',serif; }
    @page {
      size: A4 portrait;
      margin: 14mm 12mm 17mm 12mm;
      @bottom-center { content: "Page " counter(page) " of " counter(pages); font-family:'Inter',sans-serif; font-size:9px; color:#8C6B43; }
      @bottom-left { content: "${escapeHtml(coupleEn)} — Wedding Report"; font-family:'Inter',sans-serif; font-size:9px; color:#8C6B43; }
      @bottom-right { content: "Generated ${generatedShort}"; font-family:'Inter',sans-serif; font-size:9px; color:#8C6B43; }
    }
    @media print {
      body { background:#FFFFFF; }
      .toolbar { display:none !important; }
      .sheet { max-width:none; margin:0; padding:0; box-shadow:none; background:#FFFFFF; }
    }
  `;

  const thead = headers.map((h) => `<th class="${h.center ? 'center' : ''}">${h.label}</th>`).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(docTitle)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Khmer:wght@400;500;600&family=Noto+Serif+Khmer:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet" />
<style>${css}</style>
</head>
<body>
  <div class="toolbar">
    <p class="hint">Choose <strong>Save as PDF</strong> in the print dialog to download this report.</p>
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <main class="sheet">
    <header class="report-header">
      <div class="couple-en">${escapeHtml(coupleEn)}</div>
      <div class="couple-kh">${escapeHtml(coupleKh)}</div>
      <h1>${escapeHtml(title)}</h1>
      <div class="rule"><span class="line"></span><span class="diamond"></span><span class="line"></span></div>
      ${subtitle ? `<div class="subtitle">${escapeHtml(subtitle)}</div>` : ''}
      <div class="meta">Generated ${escapeHtml(generatedLong)} &bull; ${escapeHtml(weddingDate)}</div>
    </header>
    ${summaryHtml || ''}
    <table>
      <thead><tr>${thead}</tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="total-line"><span><strong>${escapeHtml(totalLine.label)}</strong></span><span>${escapeHtml(totalLine.value)}</span></div>
    <footer class="report-footer">
      <div>${escapeHtml(coupleEn)} &bull; ${escapeHtml(COUPLE_CONFIG.weddingDateDisplay.en)}</div>
      <div class="kh">${escapeHtml(coupleKh)} &bull; ${escapeHtml(COUPLE_CONFIG.weddingDateDisplay.kh)}</div>
    </footer>
  </main>
<script>
  (function () {
    var done = false;
    function go() {
      if (done) return;
      done = true;
      setTimeout(function () { window.print(); }, 250);
    }
    window.addEventListener('load', function () {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(go).catch(go);
        setTimeout(go, 4000);
      } else {
        go();
      }
    });
  })();
</script>
</body>
</html>`;
}

function openReport(html, fileName) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    // Popup blocked: download the printable HTML report instead.
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return false;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

const emptyRow = (colspan, text) => `<tr class="empty-row"><td colspan="${colspan}">${escapeHtml(text)}</td></tr>`;

/* ------------------------------ Guest list -------------------------------- */

export function exportFilteredGuestsPDF(filter = 'all') {
  const allGuests = getGuests();
  const guests = filterGuestsByStatus(allGuests, filter);
  const counts = getStatusCounts(allGuests);
  const filterLabel = (REPORT_FILTERS.find((f) => f.key === filter) || REPORT_FILTERS[0]).label;

  const rowsHtml = guests.length
    ? guests
        .map(
          (g, i) => `<tr>
            <td class="num">${i + 1}</td>
            <td>${escapeHtml(g.name)}</td>
            <td>${escapeHtml(g.invitationId)}</td>
            <td class="center">${statusPill(getGuestStatus(g))}</td>
            <td>${escapeHtml(fmtDateTime(g.createdAt))}</td>
          </tr>`
        )
        .join('')
    : emptyRow(5, 'No guests found for this selection.');

  const summaryHtml = `<section class="summary">
    ${statBox('Total Guests', counts.total)}
    ${statBox('Attending', counts.attending, STATUS_META.confirmed.color)}
    ${statBox('Not Attending', counts.notAttending, STATUS_META.declined.color)}
    ${statBox('Pending', counts.pending, STATUS_META.pending.color)}
  </section>`;

  const html = buildReportDocument({
    docTitle: `Khmer Wedding Guest List (${filterLabel})`,
    title: 'KHMER WEDDING GUEST LIST',
    subtitle: filterLabel,
    headers: [
      { label: 'No.', center: true },
      { label: 'Guest Full Name' },
      { label: 'Invitation ID' },
      { label: 'RSVP Status', center: true },
      { label: 'Created Date' },
    ],
    rowsHtml,
    summaryHtml,
    totalLine: {
      label: filter === 'all' ? 'TOTAL GUESTS' : `TOTAL — ${filterLabel.toUpperCase()}`,
      value: String(guests.length),
    },
  });

  return openReport(html, `khmer-wedding-guest-list-${filter}.html`);
}

export function exportGuestsPDF() {
  return exportFilteredGuestsPDF('all');
}

export function printGuestList(filter = 'all') {
  return exportFilteredGuestsPDF(filter);
}

/* ------------------------------ RSVP report -------------------------------- */

function buildRsvpReport() {
  const guests = getGuests();
  const counts = getStatusCounts(guests);
  const rsvpById = new Map(getRsvps().map((r) => [r.invitationId, r]));

  const sorted = [...guests].sort((a, b) => {
    const aTime = submittedAtFor(a, rsvpById);
    const bTime = submittedAtFor(b, rsvpById);
    if (aTime && bTime) return new Date(bTime) - new Date(aTime);
    if (aTime) return -1;
    if (bTime) return 1;
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  const rowsHtml = sorted.length
    ? sorted
        .map(
          (g, i) => `<tr>
            <td class="num">${i + 1}</td>
            <td>${escapeHtml(g.name)}</td>
            <td>${escapeHtml(g.invitationId)}</td>
            <td class="center">${statusPill(getGuestStatus(g))}</td>
            <td>${escapeHtml(fmtDateTime(submittedAtFor(g, rsvpById)))}</td>
          </tr>`
        )
        .join('')
    : emptyRow(5, 'No guests found.');

  const summaryHtml = `<section class="summary">
    ${statBox('Total Guests', counts.total)}
    ${statBox('Total Attending', counts.attending, STATUS_META.confirmed.color)}
    ${statBox('Total Not Attending', counts.notAttending, STATUS_META.declined.color)}
    ${statBox('Total Pending', counts.pending, STATUS_META.pending.color)}
  </section>`;

  return buildReportDocument({
    docTitle: 'Wedding RSVP Report',
    title: 'WEDDING RSVP REPORT',
    subtitle: 'Complete attendance summary',
    headers: [
      { label: 'No.', center: true },
      { label: 'Guest Name' },
      { label: 'Invitation ID' },
      { label: 'Attendance Status', center: true },
      { label: 'RSVP Submission Date' },
    ],
    rowsHtml,
    summaryHtml,
    totalLine: { label: 'TOTAL GUESTS', value: String(counts.total) },
  });
}

export function exportRSVPReportPDF() {
  return openReport(buildRsvpReport(), 'wedding-rsvp-report.html');
}

export function printRSVPReport() {
  return openReport(buildRsvpReport(), 'wedding-rsvp-report.html');
}

/* ------------------------------ Guest wishes ------------------------------- */

export function exportWishesPDF() {
  const guests = getGuests();
  const nameById = new Map(guests.map((g) => [g.invitationId, g.name]));
  const wishes = getWishes();

  const rowsHtml = wishes.length
    ? wishes
        .map(
          (w, i) => `<tr>
            <td class="num">${i + 1}</td>
            <td>${escapeHtml(nameById.get(w.invitationId) || w.invitationId || 'Guest')}</td>
            <td class="wish-text">${escapeHtml(w.wish)}</td>
            <td>${escapeHtml(fmtDateTime(w.createdAt))}</td>
          </tr>`
        )
        .join('')
    : emptyRow(4, 'No wedding wishes submitted yet.');

  const html = buildReportDocument({
    docTitle: 'Wedding Guest Wishes',
    title: 'WEDDING GUEST WISHES',
    subtitle: 'Messages of blessing from our guests',
    headers: [
      { label: 'No.', center: true },
      { label: 'Guest Name' },
      { label: 'Wedding Wishes Message' },
      { label: 'Submission Date' },
    ],
    rowsHtml,
    summaryHtml: `<section class="summary">${statBox('Total Wishes', wishes.length)}</section>`,
    totalLine: { label: 'TOTAL WISHES', value: String(wishes.length) },
  });

  return openReport(html, 'wedding-guest-wishes.html');
}

export function printWishesReport() {
  return exportWishesPDF();
}
