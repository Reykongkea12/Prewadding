import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Database, Images, UserPlus, Users } from 'lucide-react';

/**
 * "File PDF" icon.
 * lucide-react 0.453 ships no `FilePdf` glyph, so this mirrors lucide's FileText
 * geometry (document outline + folded corner) and adds a small "PDF" mark.
 */
const FilePdfIcon = ({ size = 22, strokeWidth = 1.8, className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <text
      x="12"
      y="17.2"
      textAnchor="middle"
      fontSize="5.4"
      fontWeight="700"
      fontFamily="Inter, system-ui, sans-serif"
      letterSpacing="0.2"
      fill="currentColor"
      stroke="none"
    >
      PDF
    </text>
  </svg>
);

const GUESTS_PATH = '/admin/guests';

/**
 * The mobile destinations.
 * "Add User" goes to Guest Management with ?add=1, which GuestManagement reads
 * to open the "Add guest" form straight away.
 */
const NAV_ITEMS = [
  { key: 'add', label: 'Add User', icon: UserPlus, to: `${GUESTS_PATH}?add=1`, guestsMode: 'add' },
  { key: 'data', label: 'Data User', icon: Database, to: GUESTS_PATH, guestsMode: 'data' },
  { key: 'pdf', label: 'PDF', icon: FilePdfIcon, to: '/admin/reports' },
  { key: 'list', label: 'List User', icon: Users, to: '/admin/history' },
  { key: 'photos', label: 'Photos', icon: Images, to: '/admin/photos' },
];

/** Which item should be highlighted for the current URL. */
function isItemActive(item, location) {
  const path = location.pathname;

  // Guest Management is shared by "Add User" (?add=1) and "Data User".
  if (item.to.startsWith(GUESTS_PATH)) {
    if (path !== GUESTS_PATH) return false;
    const wantsAdd = new URLSearchParams(location.search).get('add') === '1';
    return item.guestsMode === 'add' ? wantsAdd : !wantsAdd;
  }

  return path === item.to || path.startsWith(`${item.to}/`);
}

/**
 * Mobile-only bottom navigation for the Admin Dashboard.
 * Hidden from the `lg` breakpoint upwards, where the desktop sidebar takes over.
 */
export default function AdminMobileNav() {
  const location = useLocation();

  return (
    <nav
      aria-label="Admin mobile navigation"
      className="admin-bottom-nav fixed bottom-0 left-0 right-0 z-40 rounded-t-2xl border-t border-[#D5B77A]/25 bg-[#2A2018] shadow-[0_-8px_24px_rgba(42,32,24,0.35)] lg:hidden"
    >
      <ul className="mx-auto flex w-full max-w-2xl items-stretch">
        {NAV_ITEMS.map((item) => {
          const active = isItemActive(item, location);
          const Icon = item.icon;
          return (
            <li key={item.key} className="min-w-0 flex-1">
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-1 px-1 pb-2.5 pt-3 transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D5B77A]/60 ${
                  active
                    ? 'text-[#D5B77A]'
                    : 'text-[#F8F4EC]/65 hover:text-[#E8D5AA] active:text-[#E8D5AA]'
                }`}
              >
                {/* Gold marker that slides/fades in for the active tab */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 top-0 h-[3px] w-10 -translate-x-1/2 rounded-full bg-[#D5B77A] transition-all duration-300 ease-out ${
                    active ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-all duration-300 ease-out ${
                    active
                      ? 'scale-100 bg-[#D5B77A]/15'
                      : 'scale-90 bg-transparent group-hover:bg-[#D5B77A]/10 group-active:scale-95'
                  }`}
                >
                  <Icon
                    size={22}
                    strokeWidth={1.8}
                    className={`transition-transform duration-300 ease-out ${
                      active ? '-translate-y-px' : 'group-active:scale-95'
                    }`}
                  />
                </span>
                <span className="max-w-full truncate text-[11px] font-medium leading-tight tracking-[0.03em] transition-colors duration-300">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
