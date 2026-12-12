import React, { useState } from 'react';
import { Users, CalendarCheck, MessageSquare, Download, Printer, FileText, Info } from 'lucide-react';

import PageHeader from '../../components/admin/PageHeader';
import Toast, { useToast } from '../../components/admin/Toast';
import {
  REPORT_FILTERS,
  getReportCounts,
  exportFilteredGuestsPDF,
  printGuestList,
  exportRSVPReportPDF,
  printRSVPReport,
  exportWishesPDF,
} from '../../services/reportPrinter';

const cardClass = 'border border-[#D5B77A]/60 bg-white p-6 shadow-[0_2px_10px_rgba(52,41,31,0.06)]';
const primaryBtn =
  'inline-flex items-center justify-center gap-2 border border-[#D5B77A] bg-[#34291F] px-4 py-2.5 text-sm text-[#F8F4EC] transition-colors hover:bg-[#8C6B43]';
const secondaryBtn =
  'inline-flex items-center justify-center gap-2 border border-[#8C6B43] bg-white px-4 py-2.5 text-sm text-[#34291F] transition-colors hover:bg-[#F1E4C3]';
const labelClass = 'mb-1 text-[11px] uppercase tracking-[0.18em] text-[#8C6B43]';

export default function AdminReports() {
  const { toast, show } = useToast();
  const [counts] = useState(() => getReportCounts());
  const [guestFilter, setGuestFilter] = useState('all');

  const filterCounts = {
    all: counts.total,
    attending: counts.attending,
    'not-attending': counts.notAttending,
    pending: counts.pending,
  };

  const runReport = (openFn, successMessage) => {
    const opened = openFn();
    if (opened) {
      show(successMessage);
    } else {
      show('Your browser blocked the report window — it was downloaded as an HTML file instead.', 'error');
    }
  };

  const rsvpStats = [
    { label: 'Total Guests', value: counts.total, color: 'text-[#34291F]' },
    { label: 'Attending', value: counts.attending, color: 'text-[#1E7B34]' },
    { label: 'Not Attending', value: counts.notAttending, color: 'text-[#B3261E]' },
    { label: 'Pending', value: counts.pending, color: 'text-[#5F6368]' },
  ];

  return (
    <>
      <PageHeader
        title="Reports & Export"
        subtitle="Printable PDF reports for your guest list, RSVPs and wishes — generated locally from this browser's data."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Guest list */}
        <section className={cardClass}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center border border-[#D5B77A] bg-[#F8F4EC] text-[#8C6B43]">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-lg leading-tight">Guest List</h2>
                <p className="text-xs text-[#34291F]/60">Khmer Wedding Guest List report</p>
              </div>
            </div>
            <span className="border border-[#D5B77A] bg-[#F8F4EC] px-2.5 py-1 text-xs font-semibold text-[#8C6B43]">
              {filterCounts[guestFilter]} records
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#34291F]/75">
            Every invited guest with invitation ID, RSVP status and the date they were added.
            Choose a filter, then export or print.
          </p>

          <p className={`${labelClass} mt-5`}>Guest filter</p>
          <div className="flex flex-wrap gap-2">
            {REPORT_FILTERS.map((filter) => {
              const active = guestFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setGuestFilter(filter.key)}
                  className={`border px-3 py-1.5 text-xs transition-colors ${
                    active
                      ? 'border-[#D5B77A] bg-[#34291F] font-semibold text-[#F8F4EC]'
                      : 'border-[#D5B77A]/70 bg-white text-[#34291F]/80 hover:bg-[#F1E4C3]'
                  }`}
                >
                  {filter.label} ({filterCounts[filter.key]})
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={primaryBtn}
              onClick={() =>
                runReport(
                  () => exportFilteredGuestsPDF(guestFilter),
                  'Guest list opened — choose “Save as PDF” in the print dialog.'
                )
              }
            >
              <Download className="h-4 w-4" />
              Export Guests PDF
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() =>
                runReport(
                  () => printGuestList(guestFilter),
                  'Guest list opened for printing.'
                )
              }
            >
              <Printer className="h-4 w-4" />
              Print Guest List
            </button>
          </div>
        </section>

        {/* RSVP report */}
        <section className={cardClass}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center border border-[#D5B77A] bg-[#F8F4EC] text-[#8C6B43]">
                <CalendarCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-lg leading-tight">RSVP Report</h2>
                <p className="text-xs text-[#34291F]/60">Complete Wedding RSVP Report</p>
              </div>
            </div>
            <span className="border border-[#D5B77A] bg-[#F8F4EC] px-2.5 py-1 text-xs font-semibold text-[#8C6B43]">
              {counts.rsvpSubmitted} submitted
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#34291F]/75">
            Attendance for every guest with submission dates and a summary of attending,
            not attending and pending replies.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {rsvpStats.map((stat) => (
              <div key={stat.label} className="border border-[#E7DCBF] bg-[#FBF6EA] px-3 py-3 text-center">
                <div className={`font-serif text-2xl leading-none ${stat.color}`}>{stat.value}</div>
                <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8C6B43]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={primaryBtn}
              onClick={() =>
                runReport(
                  () => exportRSVPReportPDF(),
                  'RSVP report opened — choose “Save as PDF” in the print dialog.'
                )
              }
            >
              <Download className="h-4 w-4" />
              Export RSVP Report PDF
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() => runReport(() => printRSVPReport(), 'RSVP report opened for printing.')}
            >
              <Printer className="h-4 w-4" />
              Print RSVP Report
            </button>
          </div>
        </section>

        {/* Guest wishes */}
        <section className={cardClass}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center border border-[#D5B77A] bg-[#F8F4EC] text-[#8C6B43]">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-lg leading-tight">Guest Wishes</h2>
                <p className="text-xs text-[#34291F]/60">Wedding Guest Wishes report</p>
              </div>
            </div>
            <span className="border border-[#D5B77A] bg-[#F8F4EC] px-2.5 py-1 text-xs font-semibold text-[#8C6B43]">
              {counts.wishes} wishes
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#34291F]/75">
            All blessing messages your guests sent, with long messages wrapped cleanly across
            as many printed pages as needed.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={primaryBtn}
              onClick={() =>
                runReport(
                  () => exportWishesPDF(),
                  'Wishes report opened — choose “Save as PDF” in the print dialog.'
                )
              }
            >
              <FileText className="h-4 w-4" />
              Export Wishes PDF
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() =>
                runReport(() => exportWishesPDF(), 'Wishes report opened for printing.')
              }
            >
              <Printer className="h-4 w-4" />
              Print Wishes
            </button>
          </div>
        </section>

        {/* How it works */}
        <section className={`${cardClass} bg-[#FBF6EA]`}>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border border-[#D5B77A] bg-white text-[#8C6B43]">
              <Info className="h-5 w-5" />
            </span>
            <h2 className="font-serif text-lg leading-tight">How PDF export works</h2>
          </div>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#34291F]/75">
            <li>Each report opens in a print view — pick <strong>Save as PDF</strong> as the printer to download it, or send it to a real printer.</li>
            <li>Khmer text (names and wishes) is rendered with the Noto Khmer web font, so it prints correctly with no broken characters.</li>
            <li>Reports are generated instantly from the guests saved in this browser — no server or internet database is involved.</li>
            <li>If your browser blocks the report window, the report is downloaded as an HTML file instead — open it and print from there.</li>
          </ul>
        </section>
      </div>

      <Toast toast={toast} />
    </>
  );
}
