import React from 'react';
import { motion } from 'framer-motion';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import { KhmerLotusMotif } from '../ornaments/KhmerOrnaments';

const LoveStorySection = ({ lang }) => {
  const t = UI_TEXT[lang];

  return (
    <section id="story" className="py-20 sm:py-28 px-4 sm:px-6 bg-[#F8F4EC] border-t border-[#D5B77A]/30">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-2xl mx-auto mb-16 sm:mb-20"
        >
          <KhmerLotusMotif className="w-12 h-8 mx-auto mb-4 text-[#8C6B43]" />
          <p
            className={`text-xs tracking-[0.25em] uppercase text-[#8C6B43] mb-2 ${
              lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
            }`}
          >
            {t.story.eyebrow}
          </p>
          <h2
            className={`font-serif text-3xl sm:text-5xl text-[#34291F] mb-4 ${
              lang === 'kh' ? 'font-khmer leading-relaxed' : ''
            }`}
          >
            {t.story.title}
          </h2>
          <p
            className={`text-sm sm:text-base text-[#34291F]/80 leading-relaxed ${
              lang === 'kh' ? 'font-khmer leading-loose' : ''
            }`}
          >
            {t.story.subtitle}
          </p>
        </motion.div>

        <div className="relative">
          <div
            className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-[#D5B77A]/60 -translate-x-1/2"
            aria-hidden="true"
          />

          <div className="space-y-16 sm:space-y-24">
            {COUPLE_CONFIG.story.map((milestone, index) => {
              const isEven = index % 2 === 0;
              return (
                <motion.div
                  key={milestone.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                  className={`relative grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-14 items-center ${
                    isEven ? '' : 'md:[&>*:first-child]:order-2'
                  }`}
                >
                  <div
                    className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rotate-45 bg-[#D5B77A] border-2 border-[#F8F4EC] z-10"
                    aria-hidden="true"
                  />

                  <div className="bg-[#FFFFFF] p-3 border border-[#D5B77A]/60 shadow-sm">
                    <div className="overflow-hidden aspect-[4/3]">
                      <img
                        src={milestone.image}
                        alt={lang === 'kh' ? milestone.titleKh : milestone.titleEn}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                      />
                    </div>
                  </div>

                  <div className={`${isEven ? 'md:pl-4' : 'md:pr-4 md:text-right'}`}>
                    <span
                      className={`inline-block text-xs tracking-[0.22em] uppercase text-[#8C6B43] border-b border-[#D5B77A] pb-1 mb-3 ${
                        lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                      }`}
                    >
                      {lang === 'kh' ? milestone.dateKh : milestone.dateEn}
                    </span>
                    <h3
                      className={`font-serif text-2xl sm:text-3xl text-[#34291F] mb-3 ${
                        lang === 'kh' ? 'font-khmer leading-relaxed' : ''
                      }`}
                    >
                      {lang === 'kh' ? milestone.titleKh : milestone.titleEn}
                    </h3>
                    <p
                      className={`text-sm sm:text-base text-[#34291F]/80 leading-relaxed ${
                        lang === 'kh' ? 'font-khmer leading-loose' : ''
                      }`}
                    >
                      {lang === 'kh' ? milestone.descKh : milestone.descEn}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoveStorySection;
