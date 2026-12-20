import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, House, Mail } from 'lucide-react';

import { UI_TEXT } from '../../data/uiText';

/**
 * Fixed bottom navigation for the wedding site.
 * Only three destinations:
 *   Home    -> Hero section        (#home)
 *   Details -> Wedding Details     (#details)
 *   RSVP    -> RSVP section        (#rsvp)
 */
const NAV_ITEMS = [
  { id: 'home', labelKey: 'home', Icon: House },
  { id: 'details', labelKey: 'details', Icon: CalendarDays },
  { id: 'rsvp', labelKey: 'rsvp', Icon: Mail },
];

const ACTIVE_COLOR = '#B49A73';
const INACTIVE_COLOR = '#89857D';

const MobileBottomNav = ({ lang = 'en' }) => {
  const t = UI_TEXT[lang] || UI_TEXT.en;
  const [activeId, setActiveId] = useState('home');

  // Scroll spy: highlight the last of the three sections passed by the viewport.
  useEffect(() => {
    let rafId = null;

    const updateActive = () => {
      rafId = null;
      const threshold = window.innerHeight * 0.45;
      let current = NAV_ITEMS[0].id;
      NAV_ITEMS.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= threshold) current = id;
      });
      setActiveId(current);
    };

    const onScrollOrResize = () => {
      if (rafId == null) rafId = window.requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      if (rafId != null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  const scrollToSection = useCallback((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveId(id);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);

  return (
    <nav
      aria-label="Bottom Navigation"
      className="bottom-nav fixed bottom-0 left-0 right-0 z-40 rounded-t-2xl border-t border-[#E6E0D4] bg-[#FAF9F6] shadow-[0_-4px_20px_rgba(52,41,31,0.06)]"
    >
      <ul className="mx-auto flex w-full max-w-md items-stretch px-2">
        {NAV_ITEMS.map(({ id, labelKey, Icon }) => {
          const isActive = activeId === id;
          const label = t.nav?.[labelKey] || labelKey;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => scrollToSection(id)}
                aria-current={isActive ? 'location' : undefined}
                aria-label={label}
                className="group relative flex w-full flex-col items-center justify-center gap-1 rounded-t-xl px-2 pb-2 pt-2.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B49A73]/60"
                style={{ color: isActive ? ACTIVE_COLOR : INACTIVE_COLOR }}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-0 h-[2px] w-9 -translate-x-1/2 rounded-full bg-[#B49A73] transition-all duration-200 ${
                    isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  }`}
                />
                <Icon
                  size={22}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${
                    isActive ? '-translate-y-px' : 'group-active:scale-95'
                  }`}
                />
                <span
                  className={`max-w-full truncate leading-tight transition-colors duration-200 ${
                    lang === 'kh'
                      ? 'font-khmer text-[11px]'
                      : 'text-[11px] font-medium tracking-[0.04em]'
                  }`}
                >
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default MobileBottomNav;
