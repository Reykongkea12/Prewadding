import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, MailOpen } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';

// Minimum scroll distance (px) before a direction change toggles the bar.
// Ignores trackpad / iOS rubber-band jitter so the navbar never flickers.
const SCROLL_THRESHOLD = 8;

const Navbar = ({ lang, setLang, onOpenInvitation, luxury = false }) => {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lastScrollY = useRef(0);
  const t = UI_TEXT[lang];

  // Slide the navbar out of view when scrolling down and back in when
  // scrolling up. One passive listener throttled with requestAnimationFrame
  // keeps this smooth; the bar is always visible at the very top of the page
  // and while the mobile menu is open.
  useEffect(() => {
    lastScrollY.current = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const currentY = Math.max(window.scrollY, 0);
      const delta = currentY - lastScrollY.current;
      setScrolled(currentY > 40);

      // Always show at the very top (scrollY = 0) or while the mobile menu is open.
      if (currentY <= 0 || mobileMenuOpen) {
        lastScrollY.current = currentY;
        setHidden(false);
        return;
      }

      if (Math.abs(delta) < SCROLL_THRESHOLD) return;
      lastScrollY.current = currentY;
      setHidden(delta > 0); // scrolling down hides, scrolling up shows
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update(); // sync with a restored scroll position (e.g. after a reload)
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [mobileMenuOpen]);

  const navItems = [
    { href: '#home', label: t.nav.home },
    { href: '#story', label: t.nav.story },
    { href: '#gallery', label: t.nav.gallery },
    { href: '#details', label: t.nav.details },
    { href: '#location', label: t.nav.location },
    { href: '#rsvp', label: t.nav.rsvp },
  ];

  return (
    <header
      className={`site-navbar fixed top-0 left-0 right-0 z-40 w-full ${
        hidden ? '-translate-y-full' : 'translate-y-0'
      } ${
        luxury
          ? scrolled
            ? 'bg-[#261D16]/95 backdrop-blur-md border-b border-[#D5B77A]/40 py-3 shadow-[0_4px_24px_rgba(38,29,22,0.35)] text-[#F8F4EC]'
            : 'bg-gradient-to-b from-[#261D16]/85 via-[#261D16]/55 to-transparent border-b border-[#D5B77A]/35 backdrop-blur-[2px] py-4 text-[#F8F4EC]'
          : scrolled
          ? 'bg-[#F8F4EC]/95 backdrop-blur-md border-b border-[#D5B77A]/40 py-3 shadow-sm text-[#34291F]'
          : 'bg-gradient-to-b from-[#34291F]/80 to-transparent py-5 text-[#F8F4EC]'
      }`}
    >
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 ${
          luxury ? 'grid grid-cols-[1fr_auto_1fr] items-center' : 'flex items-center justify-between'
        }`}
      >
        <a
          href="#home"
          className={`flex items-center gap-3 group focus:outline-none ${luxury ? 'justify-self-start' : ''}`}
          aria-label={t.brand}
        >
          <span
            className={`font-serif text-lg tracking-wider hidden sm:inline-block ${
              lang === 'kh' ? 'font-khmer text-base' : ''
            }`}
          >
            {t.brand}
          </span>
        </a>

        <nav
          className={`hidden lg:flex items-center gap-7 ${luxury ? 'justify-self-center' : ''}`}
          aria-label="Primary Navigation"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`text-xs tracking-[0.18em] uppercase transition-colors hover:text-[#D5B77A] ${
                lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
              } ${
                luxury
                  ? 'relative pb-1 after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-[#D5B77A] after:transition-transform after:duration-300 hover:after:scale-x-100'
                  : ''
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className={`flex items-center gap-2 sm:gap-3 ${luxury ? 'justify-self-end' : ''}`}>
          <button
            type="button"
            onClick={onOpenInvitation}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs tracking-wider uppercase transition-colors ${
              luxury && !scrolled
                ? 'bg-[#D5B77A] text-[#261D16] font-semibold border-[#D5B77A] hover:bg-[#E3C88F]'
                : luxury && scrolled
                ? 'border-[#D5B77A]/60 text-[#F8F4EC] hover:bg-[#D5B77A] hover:text-[#261D16]'
                : scrolled
                ? 'border-[#8C6B43]/50 text-[#34291F] hover:bg-[#34291F] hover:text-[#F8F4EC]'
                : 'border-[#D5B77A]/60 text-[#F8F4EC] hover:bg-[#D5B77A] hover:text-[#34291F]'
            } ${lang === 'kh' ? 'font-khmer tracking-normal' : ''}`}
            title={t.replayInvite}
          >
            <MailOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.replayInvite}</span>
          </button>

          <div
            className={`inline-flex items-center border p-0.5 ${
              scrolled ? 'border-[#8C6B43]/40 bg-white/70' : 'border-[#D5B77A]/50 bg-[#34291F]/50'
            }`}
            role="group"
            aria-label="Language Switcher"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-1 text-[11px] font-medium tracking-wider transition-colors ${
                lang === 'en'
                  ? 'bg-[#D5B77A] text-[#34291F]'
                  : scrolled
                  ? 'text-[#34291F]/75 hover:text-[#34291F]'
                  : 'text-[#F8F4EC]/80 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('kh')}
              className={`font-khmer px-2 py-1 text-[11px] font-medium transition-colors ${
                lang === 'kh'
                  ? 'bg-[#D5B77A] text-[#34291F]'
                  : scrolled
                  ? 'text-[#34291F]/75 hover:text-[#34291F]'
                  : 'text-[#F8F4EC]/80 hover:text-white'
              }`}
            >
              ខ្មែរ
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 focus:outline-none"
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden bg-[#F8F4EC] text-[#34291F] border-b border-[#D5B77A]/50 overflow-hidden"
          >
            <nav className="flex flex-col px-6 py-6 space-y-4">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-1.5 border-b border-[#D5B77A]/25 text-sm tracking-[0.15em] uppercase hover:text-[#8C6B43] ${
                    lang === 'kh' ? 'font-khmer tracking-normal text-base' : ''
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
