import React from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import { KhmerLotusMotif } from '../ornaments/KhmerOrnaments';

const HeroSection = ({ lang, luxury = false }) => {
  const t = UI_TEXT[lang];
  const { scrollY } = useScroll();
  const bgY = useTransform(scrollY, [0, 700], [0, 140]);

  return (
    <section
      id="home"
      className={`relative min-h-screen w-full flex items-center justify-center overflow-hidden text-[#F8F4EC] ${
        luxury ? 'bg-[#261D16]' : 'bg-[#34291F]'
      }`}
    >
      <motion.div style={{ y: bgY }} className="absolute inset-0">
        <img
          src={COUPLE_CONFIG.heroImage}
          alt="Angkor Wat Romantic Pre-Wedding"
          className={
            luxury
              ? 'w-full h-full object-cover object-[center_35%] scale-105 brightness-[1.06] contrast-[1.05] saturate-[1.04]'
              : 'w-full h-full object-cover object-center scale-105'
          }
        />
        <div
          className="absolute inset-0"
          style={{
            background: luxury
              ? 'linear-gradient(180deg, rgba(38,29,22,0.72) 0%, rgba(38,29,22,0.36) 45%, rgba(38,29,22,0.85) 100%)'
              : 'linear-gradient(180deg, rgba(52,41,31,0.68) 0%, rgba(52,41,31,0.45) 48%, rgba(52,41,31,0.88) 100%)',
          }}
        />
      </motion.div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {[
          { left: '15%', top: '28%', delay: 0 },
          { left: '82%', top: '24%', delay: 1.2 },
          { left: '25%', top: '72%', delay: 2.1 },
          { left: '76%', top: '68%', delay: 0.7 },
        ].map((dot, idx) => (
          <motion.span
            key={idx}
            animate={{ y: [-10, 10, -10], opacity: [0.25, 0.75, 0.25] }}
            transition={{ duration: 5 + idx, repeat: Infinity, delay: dot.delay, ease: 'easeInOut' }}
            style={{ left: dot.left, top: dot.top }}
            className="absolute w-1.5 h-1.5 rounded-full bg-[#D5B77A]"
          />
        ))}
        {[
          { src: '/img/flowers/jasmine.svg', left: '6%', top: '20%', size: 40, dur: 7, delay: 0 },
          { src: '/img/flowers/rose-petal.svg', left: '89%', top: '26%', size: 32, dur: 8, delay: 1 },
          { src: '/img/flowers/cherry-blossom.svg', left: '10%', top: '66%', size: 36, dur: 7.5, delay: 2 },
          { src: '/img/flowers/jasmine.svg', left: '85%', top: '70%', size: 30, dur: 6.5, delay: 0.6 },
          { src: '/img/flowers/rose-petal.svg', left: '17%', top: '10%', size: 24, dur: 9, delay: 1.4 },
          { src: '/img/flowers/jasmine.svg', left: '79%', top: '12%', size: 26, dur: 8.5, delay: 2.2 },
        ].map((petal, idx) => (
          <motion.span
            key={`petal-${idx}`}
            animate={{ y: [0, -12, 0], rotate: [-5, 5, -5], opacity: [0.7, 0.95, 0.7] }}
            transition={{ duration: petal.dur, repeat: Infinity, delay: petal.delay, ease: 'easeInOut' }}
            style={{ left: petal.left, top: petal.top, width: petal.size, height: petal.size }}
            className="absolute"
          >
            <img
              src={petal.src}
              alt=""
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_3px_6px_rgba(38,29,22,0.45)]"
            />
          </motion.span>
        ))}
      </div>

      <div
        className={`relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center ${
          luxury ? 'pt-28 pb-20 sm:pt-32' : 'pt-24 pb-16'
        }`}
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <p
            className={`mx-auto mb-6 max-w-xl text-sm font-light leading-relaxed text-[#F8F4EC] sm:text-base ${
              lang === 'kh' ? 'font-khmer text-base leading-loose sm:text-lg' : 'font-serif italic'
            }`}
          >
            “{COUPLE_CONFIG.heroSubtitle[lang]}”
          </p>

          <KhmerLotusMotif className="w-16 h-10 mx-auto mb-5 text-[#D5B77A]" />

          <p
            className={`text-xs sm:text-sm tracking-[0.28em] uppercase text-[#D5B77A] mb-5 ${
              lang === 'kh' ? 'font-khmer tracking-normal text-base' : ''
            }`}
          >
            {t.hero.eyebrow}
          </p>

          <h1
            className={
              luxury
                ? 'font-serif text-4xl sm:text-6xl lg:text-7xl font-normal tracking-wide text-[#FFFFFF] leading-[1.08] [text-shadow:0_2px_28px_rgba(38,29,22,0.55)]'
                : 'font-serif text-3xl sm:text-5xl md:text-6xl font-normal tracking-wide text-[#FFFFFF] leading-tight'
            }
          >
            {COUPLE_CONFIG.groom.en}
          </h1>
          <p
            className={
              luxury
                ? 'font-khmer text-2xl sm:text-3xl lg:text-4xl text-[#D5B77A] mt-3 leading-relaxed [text-shadow:0_2px_18px_rgba(38,29,22,0.6)]'
                : 'font-khmer text-xl sm:text-2xl md:text-3xl text-[#D5B77A] mt-2 leading-relaxed'
            }
          >
            {COUPLE_CONFIG.groom.kh}
          </p>

          <div
            className={`flex items-center justify-center gap-4 ${luxury ? 'my-6' : 'my-4'}`}
          >
            <span className={`h-px bg-[#D5B77A]/70 ${luxury ? 'w-16 sm:w-24' : 'w-12 sm:w-20'}`} />
            <span className="font-serif italic text-2xl sm:text-3xl text-[#D5B77A]">&amp;</span>
            <span className={`h-px bg-[#D5B77A]/70 ${luxury ? 'w-16 sm:w-24' : 'w-12 sm:w-20'}`} />
          </div>

          <h1
            className={
              luxury
                ? 'font-serif text-4xl sm:text-6xl lg:text-7xl font-normal tracking-wide text-[#FFFFFF] leading-[1.08] [text-shadow:0_2px_28px_rgba(38,29,22,0.55)]'
                : 'font-serif text-3xl sm:text-5xl md:text-6xl font-normal tracking-wide text-[#FFFFFF] leading-tight'
            }
          >
            {COUPLE_CONFIG.bride.en}
          </h1>
          <p
            className={
              luxury
                ? 'font-khmer text-2xl sm:text-3xl lg:text-4xl text-[#D5B77A] mt-3 leading-relaxed [text-shadow:0_2px_18px_rgba(38,29,22,0.6)]'
                : 'font-khmer text-xl sm:text-2xl md:text-3xl text-[#D5B77A] mt-2 leading-relaxed'
            }
          >
            {COUPLE_CONFIG.bride.kh}
          </p>

          <div
            className={
              luxury
                ? 'mx-auto mt-10 block w-fit border border-[#D5B77A] bg-[#261D16]/70 px-10 py-4 backdrop-blur-sm'
                : 'mx-auto mt-8 block w-fit border border-[#D5B77A]/70 bg-[#34291F]/65 px-6 py-3 backdrop-blur-sm'
            }
          >
            <p className="text-xs uppercase tracking-[0.22em] text-[#F8F4EC] sm:text-sm">
              {COUPLE_CONFIG.weddingDateDisplay.en}
            </p>
            <p className="mt-1.5 font-khmer text-xs text-[#D5B77A] sm:text-sm">
              {COUPLE_CONFIG.weddingDateDisplay.kh}
            </p>
          </div>

          <motion.a
            href="#countdown"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="mt-9 flex flex-col items-center gap-2 text-[#D5B77A] transition-colors hover:text-white"
          >
            <span
              className={`text-[10px] uppercase tracking-[0.25em] ${
                lang === 'kh' ? 'font-khmer text-xs tracking-normal' : ''
              }`}
            >
              {t.hero.scroll}
            </span>
            <ArrowDown className="h-4 w-4" />
          </motion.a>
        </motion.div>
      </div>

    </section>
  );
};

export default HeroSection;
