import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F4EC] px-4 text-center">
      <p className="font-serif text-6xl text-[#D5B77A]">404</p>
      <h1 className="mt-3 font-serif text-2xl text-[#34291F]">Page not found</h1>
      <Link
        to="/"
        className="mt-6 border border-[#34291F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#34291F] hover:bg-[#34291F] hover:text-[#F8F4EC]"
      >
        Back to wedding site
      </Link>
    </div>
  );
}
