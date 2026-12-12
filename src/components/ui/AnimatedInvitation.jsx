import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import { KhmerLotusMotif, KbachCornerOrnament, AngkorWatWatermark } from '../ornaments/KhmerOrnaments';
import FallingFlowers from './FallingFlowers';

import './AnimatedInvitation.css';

const rand = (min, max) => min + Math.random() * (max - min);

/* Soft floating gold-dust bokeh over the dark background. */
function GoldDust() {
  const particles = useMemo(
    () =>
      Array.from({ length: 26 }, (_, index) => {
        const size = rand(4, 13);
        const duration = rand(7, 15);
        return {
          id: index,
          left: rand(2, 98),
          top: rand(4, 96),
          size,
          duration,
          delay: -rand(0, duration),
          drift: rand(-26, 26),
          opacity: rand(0.35, 0.85),
          blur: size > 9,
        };
      }),
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="gold-dust"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            filter: p.blur ? 'blur(1px)' : undefined,
            '--dust-duration': `${p.duration}s`,
            '--dust-delay': `${p.delay}s`,
            '--dust-drift': `${p.drift}px`,
            '--dust-opacity': p.opacity,
          }}
        />
      ))}
    </div>
  );
}

function LeafSvg({ className = '' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M8 40 C10 22 22 10 42 6 C40 26 28 38 12 42 C9 42 8 41 8 40 Z" fill="#2E4B34" />
      <path d="M12 38 C20 29 28 19 38 11" stroke="#55805F" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M28 18 C26 22 22 25 18 26 M33 13 C31 17 27 20 23 21" stroke="#55805F" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

function GoldBudSvg({ className = '' }) {
  return (
    <svg viewBox="0 0 24 38" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path
        d="M12 2 C17 10 19.5 17.5 16.5 25 C15 29 9 29 7.5 25 C4.5 17.5 7 10 12 2 Z"
        fill="#D9BE7F"
        stroke="#8C6B43"
        strokeWidth="1"
      />
      <path d="M12 6 C14.5 12 15.5 18 13.5 24 C12.8 26 11.2 26 10.5 24 C8.5 18 9.5 12 12 6 Z" fill="#F7E7BC" opacity="0.75" />
      <path d="M7 27 C9 31 11 33 12 35 C13 33 15 31 17 27 C14 29 10 29 7 27 Z" fill="#2E4B34" />
    </svg>
  );
}

/* Jasmine + gold buds + dark leaves + Kbach flourish dressing a card corner. */
function CornerCluster({ side }) {
  const isRight = side === 'right';
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -bottom-6 z-40 h-24 w-32 sm:-bottom-8 sm:h-28 sm:w-40 ${
        isRight ? '-right-4 sm:-right-8' : '-left-4 sm:-left-8'
      }`}
    >
      <div className={isRight ? 'h-full w-full scale-x-[-1]' : 'h-full w-full'}>
        <KbachCornerOrnament className="absolute bottom-0 left-0 h-16 w-16 -rotate-90 text-[#B9975B] sm:h-20 sm:w-20" />
        <LeafSvg className="absolute bottom-0 left-12 w-11 rotate-12 drop-shadow-[0_2px_3px_rgba(20,34,24,0.45)]" />
        <LeafSvg className="absolute bottom-7 left-1 w-9 -rotate-[38deg] drop-shadow-[0_2px_3px_rgba(20,34,24,0.45)]" />
        <img
          src="/img/flowers/jasmine.svg"
          alt=""
          draggable={false}
          className="absolute bottom-2 left-7 h-12 w-12 drop-shadow-[0_3px_5px_rgba(52,41,31,0.35)] sm:h-16 sm:w-16"
        />
        <img
          src="/img/flowers/jasmine.svg"
          alt=""
          draggable={false}
          className="absolute bottom-10 left-14 h-8 w-8 drop-shadow-[0_3px_5px_rgba(52,41,31,0.35)] sm:h-11 sm:w-11"
        />
        <GoldBudSvg className="absolute bottom-12 left-[4.6rem] w-4 drop-shadow-[0_2px_3px_rgba(52,41,31,0.4)] sm:w-5" />
        <GoldBudSvg className="absolute bottom-3 left-24 w-3.5 rotate-[18deg] drop-shadow-[0_2px_3px_rgba(52,41,31,0.4)] sm:w-4" />
      </div>
    </div>
  );
}

const AnimatedInvitation = ({ isOpen, onComplete, lang, setLang, guestName, showFlowers = false }) => {
  const [opened, setOpened] = useState(false);
  const t = UI_TEXT[lang];

  useEffect(() => {
    if (isOpen) {
      setOpened(false);
    }
  }, [isOpen]);

  const handleOpen = () => {
    if (!opened) {
      setOpened(true);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="invitation-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-x-hidden overflow-y-auto bg-[#34291F] px-4 py-8 text-[#F8F4EC]"
          role="dialog"
          aria-modal="true"
          aria-label="Wedding Invitation"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(213, 183, 122, 0.28) 0%, rgba(52, 41, 31, 0.95) 72%)',
            }}
          />

          {/* Glowing golden Angkor Wat watermark */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-[7%] z-0 flex justify-center opacity-[0.22]"
            style={{
              filter: 'drop-shadow(0 0 26px rgba(213, 183, 122, 0.3))',
              WebkitMaskImage:
                'linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)',
              maskImage:
                'linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)',
            }}
            aria-hidden="true"
          >
            <AngkorWatWatermark className="h-auto w-[170%] max-w-none sm:w-[125%] lg:w-[1080px]" />
          </div>

          <GoldDust />

          {/* Falling flowers on the envelope screen (home page only, behind the card) */}
          {showFlowers && (
            <div className="relative z-[1]">
              <FallingFlowers />
            </div>
          )}

          <KbachCornerOrnament className="pointer-events-none fixed left-4 top-4 z-[2] h-14 w-14 text-[#D5B77A]/60 sm:h-20 sm:w-20" />
          <KbachCornerOrnament className="pointer-events-none fixed right-4 top-4 z-[2] h-14 w-14 rotate-90 text-[#D5B77A]/60 sm:h-20 sm:w-20" />
          <KbachCornerOrnament className="pointer-events-none fixed bottom-4 left-4 z-[2] h-14 w-14 -rotate-90 text-[#D5B77A]/60 sm:h-20 sm:w-20" />
          <KbachCornerOrnament className="pointer-events-none fixed bottom-4 right-4 z-[2] h-14 w-14 rotate-180 text-[#D5B77A]/60 sm:h-20 sm:w-20" />

          <div className="relative z-20 mb-6 flex items-center gap-2 border border-[#D5B77A]/40 bg-[#2A2018]/80 px-3 py-1.5 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 text-xs uppercase tracking-widest transition-colors ${
                lang === 'en'
                  ? 'bg-[#D5B77A] font-semibold text-[#34291F]'
                  : 'text-[#F8F4EC]/75 hover:text-[#D5B77A]'
              }`}
            >
              English
            </button>
            <span className="text-[#D5B77A]/40">|</span>
            <button
              type="button"
              onClick={() => setLang('kh')}
              className={`px-2.5 py-1 font-khmer text-xs transition-colors ${
                lang === 'kh'
                  ? 'bg-[#D5B77A] font-semibold text-[#34291F]'
                  : 'text-[#F8F4EC]/75 hover:text-[#D5B77A]'
              }`}
            >
              ភាសាខ្មែរ
            </button>
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-lg flex-col items-center">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="w-full"
            >
              <div
                onClick={handleOpen}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpen();
                  }
                }}
                aria-label={t.invite.tapPrompt}
                className={`relative mx-auto w-full max-w-[460px] ${
                  !opened ? 'cursor-pointer' : ''
                }`}
              >
                <motion.div
                  initial={false}
                  animate={{ y: opened ? -10 : 0 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-20 mx-auto w-full border border-[#D5B77A] bg-[#F8F4EC] px-6 py-8 text-center text-[#34291F] shadow-[0_30px_60px_rgba(0,0,0,0.5)] sm:px-8 sm:py-10"
                >
                  <div className="border border-[#D5B77A]/60 p-4 sm:p-6">
                    {guestName && (
                      <div className="mb-4 border-b border-[#D5B77A]/40 pb-4">
                        <p
                          className={`text-[11px] uppercase tracking-[0.22em] text-[#8C6B43] sm:text-xs ${
                            lang === 'kh' ? 'font-khmer text-sm tracking-normal' : ''
                          }`}
                        >
                          {t.invite.dear}
                        </p>
                        <p className="mt-1 break-words font-serif text-xl text-[#34291F] sm:text-2xl">
                          {guestName}
                        </p>
                      </div>
                    )}
                    <KhmerLotusMotif className="mx-auto mb-3 h-8 w-12 text-[#8C6B43]" />
                    <p className="mb-3 font-khmer text-base leading-relaxed text-[#8C6B43] sm:text-lg">
                      {UI_TEXT.kh.invite.header}
                    </p>

                    <h2 className="font-serif text-xl leading-snug text-[#34291F] sm:text-2xl">
                      {COUPLE_CONFIG.groom.en}
                    </h2>
                    <p className="mt-1 font-khmer text-base leading-relaxed text-[#8C6B43] sm:text-lg">
                      {COUPLE_CONFIG.groom.kh}
                    </p>

                    <div className="my-2.5 flex items-center justify-center gap-3 text-[#D5B77A]">
                      <span className="h-px w-10 bg-[#D5B77A]" />
                      <span className="font-serif text-base italic text-[#8C6B43]">&amp;</span>
                      <span className="h-px w-10 bg-[#D5B77A]" />
                    </div>

                    <h2 className="font-serif text-xl leading-snug text-[#34291F] sm:text-2xl">
                      {COUPLE_CONFIG.bride.en}
                    </h2>
                    <p className="mt-1 font-khmer text-base leading-relaxed text-[#8C6B43] sm:text-lg">
                      {COUPLE_CONFIG.bride.kh}
                    </p>

                    <div className="mt-4 border-t border-[#D5B77A]/40 pt-4">
                      <p className="text-xs font-medium uppercase tracking-wider text-[#34291F] sm:text-sm">
                        {COUPLE_CONFIG.weddingDateDisplay.en}
                      </p>
                      <p className="mt-1 font-khmer text-xs leading-relaxed text-[#8C6B43] sm:text-sm">
                        {COUPLE_CONFIG.weddingDateDisplay.kh}
                      </p>
                    </div>

                    <AnimatePresence>
                      {opened && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          transition={{ duration: 0.6, delay: 0.35 }}
                          className="overflow-hidden"
                        >
                          <p
                            className={`mt-4 text-xs leading-relaxed text-[#34291F]/85 sm:text-sm ${
                              lang === 'kh' ? 'font-khmer leading-loose' : ''
                            }`}
                          >
                            {t.invite.blessing}
                          </p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onComplete();
                            }}
                            className={`mt-6 inline-flex items-center justify-center gap-2 border border-[#D5B77A] bg-[#34291F] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#F8F4EC] transition-colors hover:bg-[#8C6B43] sm:text-sm ${
                              lang === 'kh' ? 'font-khmer tracking-normal' : ''
                            }`}
                          >
                            <span>{t.invite.enterBtn}</span>
                            <ChevronRight className="h-4 w-4 text-[#D5B77A]" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>

                <CornerCluster side="left" />
                <CornerCluster side="right" />

                <AnimatePresence>
                  {!opened && (
                    <motion.button
                      type="button"
                      onClick={handleOpen}
                      initial={{ opacity: 0, scale: 0.6, x: '-50%', rotate: -10 }}
                      animate={{ opacity: 1, scale: 1, x: '-50%', rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.5, x: '-50%', rotate: -14 }}
                      transition={{ duration: 0.55, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      aria-label={t.invite.tapPrompt}
                      className="absolute -bottom-9 left-1/2 z-50 h-20 w-20 cursor-pointer sm:h-24 sm:w-24"
                    >
                      <span
                        className="wax-seal flex h-full w-full items-center justify-center"
                        style={{
                          borderRadius: '48% 52% 51% 49% / 52% 48% 51% 49%',
                          background:
                            'radial-gradient(circle at 35% 30%, #F7E7BC 0%, #E5C98B 38%, #D5B77A 62%, #A07C3F 88%, #8C6B43 100%)',
                          boxShadow:
                            '0 12px 26px rgba(0,0,0,0.5), 0 0 32px rgba(213,183,122,0.45), inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -4px 8px rgba(90,64,24,0.55)',
                        }}
                      >
                        <span className="absolute inset-[7px] rounded-full border border-[#8C6B43]/70" />
                        <KhmerLotusMotif className="h-8 w-11 text-[#6D5326] drop-shadow-[0_1px_0_rgba(255,244,214,0.65)]" />
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            <AnimatePresence>
              {!opened && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, delay: 0.7 }}
                  className="mt-16 text-center font-khmer text-sm leading-relaxed text-[#D5B77A] sm:mt-20 sm:text-base"
                >
                  {UI_TEXT.kh.invite.tapPrompt}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AnimatedInvitation;
