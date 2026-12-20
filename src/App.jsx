import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import FallingFlowers from './components/ui/FallingFlowers';

import WeddingSite from './pages/WeddingSite';
import PersonalizedInvitationWrapper from './pages/PersonalizedInvitationWrapper';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from './components/admin/ProtectedRoute';

// Admin screens are lazy-loaded so guests never download them.
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const WeddingContent = lazy(() => import('./pages/admin/WeddingContent'));
const GuestManagement = lazy(() => import('./pages/admin/GuestManagement'));
const InvitationHistory = lazy(() => import('./pages/admin/InvitationHistory'));
const RsvpManagement = lazy(() => import('./pages/admin/RsvpManagement'));
const GiftManagement = lazy(() => import('./pages/admin/GiftManagement'));
const GuestWishes = lazy(() => import('./pages/admin/GuestWishes'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));

const Fallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#F8F4EC] text-sm text-[#8C6B43]">
    Loading…
  </div>
);

export default function App() {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin');

  return (
    <>
      {/* Falling flowers on every public page (home, invitation, not-found) — never in Admin */}
      {!isAdminPage && <FallingFlowers />}
      <Suspense fallback={<Fallback />}>
      <Routes>
        {/* Public wedding site */}
        <Route path="/" element={<WeddingSite />} />

        {/* Personal invitation (outside the main site wrapper) */}
        <Route path="/invitation/:invitationId" element={<PersonalizedInvitationWrapper />} />
        <Route path="/invite/:guestId" element={<PersonalizedInvitationWrapper />} />

        {/* Admin */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="content" element={<WeddingContent />} />
            <Route path="guests" element={<GuestManagement />} />
            <Route path="history" element={<InvitationHistory />} />
            <Route path="rsvps" element={<RsvpManagement />} />
            <Route path="gifts" element={<GiftManagement />} />
            <Route path="wishes" element={<GuestWishes />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </>
  );
}
