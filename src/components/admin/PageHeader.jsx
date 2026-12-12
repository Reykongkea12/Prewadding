import React from 'react';

export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-serif text-2xl text-[#34291F] sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[#34291F]/70">{subtitle}</p>}
        <div className="mt-3 h-px w-16 bg-[#D5B77A]" />
      </div>
      {action}
    </div>
  );
}

export function LoadState({ loading, error, onRetry, children }) {
  if (loading) {
    return (
      <div className="border border-[#D5B77A]/50 bg-white p-10 text-center text-sm text-[#8C6B43]">
        Loading…
      </div>
    );
  }
  if (error) {
    return (
      <div className="border border-red-300 bg-red-50 p-6 text-sm text-red-800">
        <p className="mb-3">{error.message || 'Something went wrong while loading data.'}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="border border-red-400 px-3 py-1.5 text-xs uppercase tracking-wider hover:bg-red-100"
          >
            Try again
          </button>
        )}
      </div>
    );
  }
  return children;
}
