import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Image,
  Images,
  Users,
  History as HistoryIcon,
  CalendarCheck,
  MessageSquare,
  HandCoins,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Info,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { isFirebaseConfigured } from '../../lib/firebase';
import AdminMobileNav from './AdminMobileNav';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/content', label: 'Wedding Content', icon: Image },
  { to: '/admin/guests', label: 'Guest Management', icon: Users },
  { to: '/admin/history', label: 'Invitation History', icon: HistoryIcon },
  { to: '/admin/rsvps', label: 'RSVP Management', icon: CalendarCheck },
  { to: '/admin/gifts', label: 'Wedding Gifts', icon: HandCoins },
  { to: '/admin/wishes', label: 'Guest Wishes', icon: MessageSquare },
  { to: '/admin/photos', label: 'Guest Photos', icon: Images },
  { to: '/admin/reports', label: 'Reports & Export', icon: FileText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

function SidebarContent({ onNavigate, onLogout }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#D5B77A]/30 px-6 py-7 text-center">
        <p className="font-serif text-xl tracking-wide text-[#E8D5AA]">Wedding Admin</p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.25em] text-[#D5B77A]">
          Dalin &amp; Chrian
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Admin navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                isActive
                  ? 'bg-[#D5B77A] text-[#34291F]'
                  : 'text-[#F8F4EC]/80 hover:bg-[#D5B77A]/15 hover:text-[#E8D5AA]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[#D5B77A]/30 p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 px-4 py-3 text-sm text-[#F8F4EC]/80 hover:bg-[#D5B77A]/15 hover:text-[#E8D5AA]"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8F4EC] font-sans text-[#34291F]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-[#2A2018] lg:block">
        <SidebarContent onNavigate={() => {}} onLogout={handleLogout} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#D5B77A]/40 bg-[#2A2018] px-4 py-3 text-[#F8F4EC] lg:hidden">
        <p className="font-serif text-lg text-[#E8D5AA]">Wedding Admin</p>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          className="p-1.5"
        >
          <Menu className="h-6 w-6" />
        </button>
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-[#2A2018] shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 p-2 text-[#F8F4EC]"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setDrawerOpen(false)} onLogout={handleLogout} />
          </aside>
        </div>
      )}

      <main className="admin-bottom-nav-offset lg:pl-64">
        <div className="flex items-start gap-3 border-b border-[#D5B77A] bg-[#F1E4C3] px-5 py-3 text-xs text-[#5A4524] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {isFirebaseConfigured ? (
            <p>
              <strong>Firebase connected:</strong> wedding photos, content, guest invitations,
              RSVPs and wishes are saved in Firestore and shared on every device.
            </p>
          ) : (
            <p>
              <strong>Demo mode:</strong> add real Firebase keys (.env.local / Vercel Environment
              Variables) so guest invitations, RSVPs, wishes and Wedding Content are saved in
              Firestore for all devices â€” see DEPLOY_VERCEL_KHMER.md.
            </p>
          )}
        </div>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </main>

      {/* Mobile-only bottom navigation — the desktop sidebar above stays unchanged */}
      <AdminMobileNav />
    </div>
  );
}
