import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import useCountdown from '../../hooks/useCountdown';
import {
  AngkorSilhouetteDivider,
  KbachCornerOrnament,
} from '../ornaments/KhmerOrnaments';

const CountdownSection = ({ lang }) => {
  const t = UI_TEXT[lang];
  const { days, hours, minutes, seconds, isCompleted } = useCountdown(COUPLE_CONFIG.weddingDateISO);

  const units = [
    { value: days, label: t.countdown.days },
    { value: hours, label: t.countdown.hours },
    { value: minutes, label: t.countdown.minutes },
    { value: seconds, label: t.countdown.seconds },
  ];

  return (
    <section id="countdown" className="py-20 sm:py-24 px-4 sm:px-6 bg-[#F8F4EC] relative">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
          className="relative bg-[#FFFFFF] border border-[#D5B77A] p-8 sm:p-14 text-center shadow-sm"
        >
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute top-2 left-2" />
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute top-2 right-2 rotate-90" />
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute bottom-2 left-2 -rotate-90" />
          <KbachCornerOrnament className="w-10 h-10 text-[#D5B77A] absolute bottom-2 right-2 rotate-180" />

          <p
            className={`text-xs tracking-[0.25em] uppercase text-[#8C6B43] mb-2 ${
              lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
            }`}
          >
            {t.countdown.eyebrow}
          </p>
          <h2
            className={`font-serif text-2xl sm:text-4xl text-[#34291F] mb-3 ${
              lang === 'kh' ? 'font-khmer leading-relaxed' : ''
            }`}
          >
            {t.countdown.title}
          </h2>
          <p
            className={`text-sm sm:text-base text-[#8C6B43] ${
              lang === 'kh' ? 'font-khmer leading-relaxed' : 'font-serif'
            }`}
          >
            {lang === 'kh'
              ? COUPLE_CONFIG.weddingDateDisplay.kh
              : COUPLE_CONFIG.weddingDateDisplay.en}
          </p>

          <AngkorSilhouetteDivider className="w-64 sm:w-80 mx-auto my-6 text-[#D5B77A]" />

          {isCompleted ? (
            <p
              className={`font-serif text-2xl text-[#8C6B43] py-6 ${
                lang === 'kh' ? 'font-khmer' : ''
              }`}
            >
              {t.countdown.completed}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto mt-8">
              {units.map((unit) => (
                <div
                  key={unit.label}
                  className="border border-[#D5B77A]/60 bg-[#F8F4EC]/70 py-6 px-3 flex flex-col items-center justify-center"
                >
                  <AnimatePresence mode="popLayout">
                    <motion.span
                      key={unit.value}
                      initial={{ y: -8, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 8, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="font-serif text-3xl sm:text-5xl text-[#34291F] tabular-nums"
                    >
                      {String(unit.value).padStart(2, '0')}
                    </motion.span>
                  </AnimatePresence>
                  <span
                    className={`mt-2 text-xs tracking-[0.2em] uppercase text-[#8C6B43] ${
                      lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                    }`}
                  >
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default CountdownSection;
