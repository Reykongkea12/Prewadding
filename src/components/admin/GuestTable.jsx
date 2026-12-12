import React, { useState } from 'react';
import { Copy, Pencil, Trash2, Share2, Send, MessageCircle, Phone, QrCode, ExternalLink } from 'lucide-react';

import StatusBadge from './StatusBadge';

const SHARE_OPTIONS = [
  { key: 'share', label: 'Share…', icon: Share2 },
  { key: 'telegram', label: 'Telegram', icon: Send },
  { key: 'messenger', label: 'Messenger', icon: MessageCircle },
  { key: 'whatsapp', label: 'WhatsApp', icon: Phone },
];

/**
 * Guest list with copy-link, share menu, edit and delete actions.
 * The parent owns the data and the handlers; search filtering happens before this component.
 */
export default function GuestTable({ guests, onEdit, onDelete, onCopy, onShare, onQr, onViewInvitation }) {
  const [menuFor, setMenuFor] = useState(null);

  return (
    <div className="overflow-x-auto border border-[#D5B77A]/60 bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-[#F1E9DA] text-[11px] uppercase tracking-[0.15em] text-[#8C6B43]">
          <tr>
            <th className="px-4 py-3 font-semibold">Guest</th>
            <th className="hidden px-4 py-3 font-semibold sm:table-cell">Phone</th>
            <th className="px-4 py-3 font-semibold">RSVP</th>
            <th className="hidden px-4 py-3 font-semibold md:table-cell">Invitation ID</th>
            <th className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {guests.map((guest) => (
            <tr key={guest.id} className="border-t border-[#D5B77A]/30 hover:bg-[#F8F4EC]/60">
              <td className="px-4 py-3">
                <div className="font-medium text-[#34291F]">{guest.name}</div>
                {guest.category && (
                  <span className="mt-1 inline-block border border-[#D5B77A]/80 bg-[#F8F4EC] px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8C6B43]">
                    {guest.category}
                  </span>
                )}
              </td>
              <td className="hidden px-4 py-3 text-[#34291F]/80 sm:table-cell">{guest.phone || '—'}</td>
              <td className="px-4 py-3">
                <StatusBadge status={guest.rsvpStatus} />
              </td>
              <td className="hidden px-4 py-3 font-mono text-xs text-[#34291F]/70 md:table-cell">
                {guest.invitationId}
              </td>
              <td className="px-4 py-3">
                <div className="relative flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onQr?.(guest)}
                    title="Generate QR code"
                    aria-label={`QR code for ${guest.name}`}
                    className="p-2 text-[#8C6B43] hover:bg-[#F1E9DA]"
                  >
                    <QrCode className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onViewInvitation?.(guest)}
                    title="View invitation"
                    aria-label={`View invitation for ${guest.name}`}
                    className="p-2 text-[#8C6B43] hover:bg-[#F1E9DA]"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onCopy(guest)}
                    title="Copy invitation link"
                    aria-label={`Copy invitation link for ${guest.name}`}
                    className="p-2 text-[#8C6B43] hover:bg-[#F1E9DA]"
                  >
                    <Copy className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setMenuFor(menuFor === guest.id ? null : guest.id)}
                    title="Share invitation"
                    aria-label={`Share invitation with ${guest.name}`}
                    aria-expanded={menuFor === guest.id}
                    className="p-2 text-[#8C6B43] hover:bg-[#F1E9DA]"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>

                  {menuFor === guest.id && (
                    <>
                      <button
                        type="button"
                        aria-label="Close share menu"
                        className="fixed inset-0 z-10 cursor-default"
                        onClick={() => setMenuFor(null)}
                      />
                      <div className="absolute right-0 top-full z-20 mt-1 w-44 border border-[#D5B77A] bg-[#F8F4EC] py-1 shadow-xl">
                        {SHARE_OPTIONS.map(({ key, label, icon: Icon }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setMenuFor(null);
                              onShare(guest, key);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-[#34291F] hover:bg-[#F1E9DA]"
                          >
                            <Icon className="h-4 w-4 text-[#8C6B43]" />
                            {label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onEdit(guest)}
                    title="Edit guest"
                    aria-label={`Edit ${guest.name}`}
                    className="p-2 text-[#8C6B43] hover:bg-[#F1E9DA]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(guest)}
                    title="Delete guest"
                    aria-label={`Delete ${guest.name}`}
                    className="p-2 text-[#8C2F2F] hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
