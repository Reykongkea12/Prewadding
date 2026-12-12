import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Calendar, Clock } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import { KhmerLotusMotif, KbachCornerOrnament } from '../ornaments/KhmerOrnaments';

const WeddingDetailsSection = ({ lang }) => {
  const t = UI_TEXT[lang];

  return (
    <section id="details" className="py-20 sm:py-28 px-4 sm:px-6 bg-[#F8F4EC] border-t border-[#D5B77A]/30">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <KhmerLotusMotif className="w-12 h-8 mx-auto mb-4 text-[#8C6B43]" />
          <p
            className={`text-xs tracking-[0.25em] uppercase text-[#8C6B43] mb-2 ${
              lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
            }`}
          >
            {t.details.eyebrow}
          </p>
          <h2
            className={`font-serif text-3xl sm:text-5xl text-[#34291F] ${
              lang === 'kh' ? 'font-khmer leading-relaxed' : ''
            }`}
          >
            {t.details.title}
          </h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative bg-[#FFFFFF] border border-[#D5B77A] p-6 sm:p-12 shadow-sm"
        >
          <KbachCornerOrnament className="w-12 h-12 text-[#D5B77A] absolute top-3 left-3" />
          <KbachCornerOrnament className="w-12 h-12 text-[#D5B77A] absolute top-3 right-3 rotate-90" />
          <KbachCornerOrnament className="w-12 h-12 text-[#D5B77A] absolute bottom-3 left-3 -rotate-90" />
          <KbachCornerOrnament className="w-12 h-12 text-[#D5B77A] absolute bottom-3 right-3 rotate-180" />

          <div className="border border-[#D5B77A]/40 p-6 sm:p-10">
            <p
              className={`text-center text-xs tracking-[0.24em] uppercase text-[#8C6B43] mb-8 ${
                lang === 'kh' ? 'font-khmer tracking-normal text-base' : ''
              }`}
            >
              {t.details.cardHeader}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-10 border-b border-[#D5B77A]/40 text-center">
              <div className="flex flex-col items-center">
                <Calendar className="w-6 h-6 text-[#8C6B43] mb-3" />
                <h3
                  className={`text-xs tracking-[0.2em] uppercase text-[#8C6B43] mb-2 ${
                    lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                  }`}
                >
                  {t.details.dateLabel}
                </h3>
                <p className="font-serif text-lg sm:text-xl text-[#34291F]">
                  {COUPLE_CONFIG.weddingDateDisplay.en}
                </p>
                <p className="font-khmer text-sm sm:text-base text-[#8C6B43] mt-1">
                  {COUPLE_CONFIG.weddingDateDisplay.kh}
                </p>
              </div>

              <div className="flex flex-col items-center">
                <MapPin className="w-6 h-6 text-[#8C6B43] mb-3" />
                <h3
                  className={`text-xs tracking-[0.2em] uppercase text-[#8C6B43] mb-2 ${
                    lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                  }`}
                >
                  {t.details.venueLabel}
                </h3>
                <p className="font-serif text-lg sm:text-xl text-[#34291F]">
                  {COUPLE_CONFIG.venue.nameEn}
                </p>
                <p className="font-khmer text-sm sm:text-base text-[#8C6B43] mt-1">
                  {COUPLE_CONFIG.venue.nameKh}
                </p>
              </div>
            </div>

            <div className="pt-10">
              <h3
                className={`text-center font-serif text-2xl text-[#34291F] mb-8 ${
                  lang === 'kh' ? 'font-khmer' : ''
                }`}
              >
                {t.details.scheduleTitle}
              </h3>

              <div className="space-y-6 max-w-3xl mx-auto">
                {COUPLE_CONFIG.schedule.map((event, i) => (
                  <div
                    key={i}
                    className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-5 border-b border-[#D5B77A]/25 last:border-b-0"
                  >
                    <div className="sm:w-1/3 flex items-center gap-2 text-[#8C6B43]">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span
                        className={`text-xs sm:text-sm font-semibold tracking-wider uppercase ${
                          lang === 'kh' ? 'font-khmer tracking-normal' : ''
                        }`}
                      >
                        {lang === 'kh' ? event.timeKh : event.timeEn}
                      </span>
                    </div>
                    <div className="sm:w-2/3">
                      <h4
                        className={`font-serif text-lg text-[#34291F] ${
                          lang === 'kh' ? 'font-khmer leading-relaxed' : ''
                        }`}
                      >
                        {lang === 'kh' ? event.titleKh : event.titleEn}
                      </h4>
                      <p
                        className={`text-xs sm:text-sm text-[#34291F]/75 mt-1 leading-relaxed ${
                          lang === 'kh' ? 'font-khmer leading-loose' : ''
                        }`}
                      >
                        {lang === 'kh' ? event.descKh : event.descEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#D5B77A]/40 text-center bg-[#F8F4EC]/70 p-5">
              <p
                className={`text-xs tracking-[0.2em] uppercase text-[#8C6B43] font-semibold mb-1 ${
                  lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                }`}
              >
                {t.details.dressCodeTitle}
              </p>
              <p
                className={`text-xs sm:text-sm text-[#34291F]/85 ${
                  lang === 'kh' ? 'font-khmer leading-loose' : ''
                }`}
              >
                {t.details.dressCodeDesc}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default WeddingDetailsSection;
