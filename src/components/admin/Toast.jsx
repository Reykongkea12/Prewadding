import React, { useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const show = useCallback((message, type = 'success') => {
    clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  return { toast, show };
}

export default function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div
      role="status"
      className={`admin-bottom-nav-above fixed bottom-5 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 border px-4 py-3 text-sm shadow-xl ${
        isError
          ? 'border-red-300 bg-red-50 text-red-800'
          : 'border-[#D5B77A] bg-[#34291F] text-[#F8F4EC]'
      }`}
    >
      {isError ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4 text-[#D5B77A]" />}
      <span>{toast.message}</span>
    </div>
  );
}
