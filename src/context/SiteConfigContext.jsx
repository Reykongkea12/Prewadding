import React, { createContext, useContext, useEffect, useState } from 'react';

import { COUPLE_CONFIG } from '../data/coupleConfig';
import { loadSiteConfig } from '../services/siteConfig';

const SiteConfigContext = createContext({ config: COUPLE_CONFIG, ready: false });

export const useSiteConfig = () => useContext(SiteConfigContext);

// Loads saved wedding content (Firebase settings/site, or this browser in
// demo mode) and merges it into COUPLE_CONFIG before rendering the site, so
// every existing section shows the Admin edits with its original design.
export function SiteConfigProvider({ children }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadSiteConfig()
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F8F4EC] px-6 text-center">
        <p className="font-serif text-xl text-[#34291F]">Loading…</p>
        <p className="font-khmer text-sm text-[#8C6B43]">កំពុងផ្ទុក…</p>
      </div>
    );
  }

  return (
    <SiteConfigContext.Provider value={{ config: COUPLE_CONFIG, ready }}>
      {children}
    </SiteConfigContext.Provider>
  );
}
