import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';

import { KhmerLotusMotif, KbachCornerOrnament } from '../ornaments/KhmerOrnaments';

// Bilingual on purpose: these screens show before the guest can pick a language.
function Frame({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#34291F] px-4 py-10 text-[#F8F4EC]">
      <div className="relative w-full max-w-md border border-[#D5B77A]/70 bg-[#2A2018] p-8 text-center sm:p-10">
        <KbachCornerOrnament className="absolute left-2 top-2 h-9 w-9 text-[#D5B77A]/70" />
        <KbachCornerOrnament className="absolute right-2 top-2 h-9 w-9 rotate-90 text-[#D5B77A]/70" />
        <KbachCornerOrnament className="absolute bottom-2 left-2 h-9 w-9 -rotate-90 text-[#D5B77A]/70" />
        <KbachCornerOrnament className="absolute bottom-2 right-2 h-9 w-9 rotate-180 text-[#D5B77A]/70" />
        {children}
      </div>
    </div>
  );
}

export function InvitationLoading() {
  return (
    <Frame>
      <div role="status" aria-live="polite">
        <Loader2 className="mx-auto mb-5 h-8 w-8 animate-spin text-[#D5B77A]" />
        <p className="font-serif text-lg text-[#E8D5AA]">Preparing your invitation…</p>
        <p className="font-khmer mt-2 text-sm text-[#CFC2AD]">កំពុងរៀបចំលិខិតអញ្ជើញរបស់លោកអ្នក…</p>
      </div>
    </Frame>
  );
}

export function InvitationNotFound() {
  return (
    <Frame>
      <KhmerLotusMotif className="mx-auto mb-4 h-10 w-16 text-[#D5B77A]" />
      <h1 className="font-serif text-2xl text-[#E8D5AA]">We couldn’t find this invitation</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#CFC2AD]">
        Sorry, this invitation link is invalid. Please check the link you received, or contact the
        couple for a new one.
      </p>
      <p className="font-khmer mt-4 text-sm text-[#D5B77A]">
        រកមិនឃើញលិខិតអញ្ជើញនេះទេ។ សូមពិនិត្យតំណដែលអ្នកបានទទួល ឬទាក់ទងគូស្វាមីភរិយា។
      </p>
      <Link
        to="/"
        className="mt-7 inline-block border border-[#D5B77A] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#D5B77A] transition-colors hover:bg-[#D5B77A] hover:text-[#34291F]"
      >
        Visit wedding site
      </Link>
    </Frame>
  );
}

export function InvitationError({ onRetry }) {
  return (
    <Frame>
      <KhmerLotusMotif className="mx-auto mb-4 h-10 w-16 text-[#D5B77A]" />
      <h1 className="font-serif text-2xl text-[#E8D5AA]">Something went wrong</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#CFC2AD]">
        We couldn’t load your invitation right now. Please check your connection and try again.
      </p>
      <p className="font-khmer mt-4 text-sm text-[#D5B77A]">
        មិនអាចបើកលិខិតអញ្ជើញបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្តងទៀត។
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-7 inline-flex items-center gap-2 border border-[#D5B77A] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#D5B77A] transition-colors hover:bg-[#D5B77A] hover:text-[#34291F]"
      >
        <RefreshCw className="h-4 w-4" />
        Try again
      </button>
    </Frame>
  );
}
