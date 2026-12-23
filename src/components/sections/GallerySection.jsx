import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, ImageOff } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import { AngkorSilhouetteDivider } from '../ornaments/KhmerOrnaments';

const ASPECT_CLASSES = {
  tall: 'aspect-[3/4]',
  wide: 'aspect-[4/3]',
  square: 'aspect-square',
};

const GalleryImage = ({ src, alt, className = '' }) => {
  const [status, setStatus] = useState('loading');
  return (
    <span className="absolute inset-0">
      {status !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`h-full w-full object-cover transition-transform duration-700 ${className}`}
        />
      )}
      {status === 'loading' && (
        <span className="absolute inset-0 animate-pulse bg-[#D5B77A]/20" aria-hidden="true" />
      )}
      {status === 'error' && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#F8F4EC] p-4 text-center">
          <ImageOff className="h-8 w-8 text-[#8C6B43]" />
          <span className="text-xs text-[#8C6B43]">Photo unavailable</span>
        </span>
      )}
    </span>
  );
};

const GallerySection = ({ lang }) => {
  const t = UI_TEXT[lang];
  const [activeFilter, setActiveFilter] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [lightboxFailed, setLightboxFailed] = useState(false);

  useEffect(() => {
    setLightboxFailed(false);
  }, [lightboxIndex]);

  const filteredPhotos = useMemo(() => {
    if (activeFilter === 'all') return COUPLE_CONFIG.gallery;
    return COUPLE_CONFIG.gallery.filter((item) => item.category === activeFilter);
  }, [activeFilter]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev + 1) % filteredPhotos.length);
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev - 1 + filteredPhotos.length) % filteredPhotos.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, filteredPhotos.length]);

  const filterKeys = ['all', 'angkor', 'silk', 'courtyard'];

  return (
    <section id="gallery" className="py-20 sm:py-28 px-4 sm:px-6 bg-[#F8F4EC] border-t border-[#D5B77A]/30">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p
            className={`text-xs tracking-[0.25em] uppercase text-[#8C6B43] mb-2 ${
              lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
            }`}
          >
            {t.gallery.eyebrow}
          </p>
          <h2
            className={`font-serif text-3xl sm:text-5xl text-[#34291F] ${
              lang === 'kh' ? 'font-khmer leading-relaxed' : ''
            }`}
          >
            {t.gallery.title}
          </h2>
          <AngkorSilhouetteDivider className="w-64 mx-auto mt-5 text-[#D5B77A]" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-12">
          {filterKeys.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveFilter(key);
                setLightboxIndex(null);
              }}
              className={`px-4 py-2 text-xs tracking-[0.18em] uppercase border transition-colors ${
                activeFilter === key
                  ? 'bg-[#34291F] text-[#F8F4EC] border-[#34291F]'
                  : 'bg-[#F8F4EC] text-[#34291F] border-[#D5B77A]/60 hover:border-[#8C6B43]'
              } ${lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''}`}
            >
              {t.gallery.filters[key]}
            </button>
          ))}
        </div>

        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {filteredPhotos.map((photo, idx) => (
            <motion.button
              key={photo.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              aria-label={lang === 'kh' ? photo.titleKh : photo.titleEn}
              className="break-inside-avoid group relative cursor-pointer w-full block bg-[#F8F4EC] p-2.5 border border-[#D5B77A]/50 hover:border-[#8C6B43] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6B43]"
            >
              <div
                className={`relative overflow-hidden ${ASPECT_CLASSES[photo.aspect] || 'aspect-[4/3]'}`}
              >
                <GalleryImage
                  src={photo.url}
                  alt={lang === 'kh' ? photo.titleKh : photo.titleEn}
                  className="group-hover:scale-105"
                />
              </div>
                <div className="absolute inset-0 bg-[#34291F]/0 group-hover:bg-[#34291F]/35 transition-colors duration-500 [@media(hover:none)]:bg-[#34291F]/35 flex items-end p-5">
                  <figcaption
                    className={`opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-300 text-[#F8F4EC] text-sm tracking-wide ${
                      lang === 'kh' ? 'font-khmer' : 'font-serif italic'
                    }`}
                  >
                    {lang === 'kh' ? photo.titleKh : photo.titleEn}
                  </figcaption>
                </div>
            </motion.button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {lightboxIndex !== null && filteredPhotos[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#34291F]/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Gallery Lightbox"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-5 right-5 z-20 p-2.5 border border-[#D5B77A]/60 text-[#F8F4EC] hover:bg-[#D5B77A] hover:text-[#34291F] transition-colors"
              aria-label="Close Lightbox"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) => (prev - 1 + filteredPhotos.length) % filteredPhotos.length);
              }}
              className="absolute left-3 sm:left-8 z-20 p-3 border border-[#D5B77A]/60 bg-[#34291F]/80 text-[#F8F4EC] hover:bg-[#D5B77A] hover:text-[#34291F] transition-colors"
              aria-label="Previous Image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <motion.div
              key={filteredPhotos[lightboxIndex].id}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl max-h-[85vh] flex flex-col items-center"
            >
              {lightboxFailed ? (
                <div className="flex flex-col items-center justify-center gap-3 max-w-md py-16 text-center">
                  <ImageOff className="h-10 w-10 text-[#D5B77A]" />
                  <p className="text-[#F8F4EC] text-sm">
                    {lang === 'kh' ? 'រូបភាពមិនមាន' : 'Photo unavailable'}
                  </p>
                </div>
              ) : (
                <img
                  src={filteredPhotos[lightboxIndex].url}
                  alt={
                    lang === 'kh'
                      ? filteredPhotos[lightboxIndex].titleKh
                      : filteredPhotos[lightboxIndex].titleEn
                  }
                  onError={() => setLightboxFailed(true)}
                  className="max-h-[74vh] w-auto object-contain border border-[#D5B77A]/60 shadow-2xl"
                />
              )}
              <p
                className={`mt-4 text-center text-[#F8F4EC] text-sm sm:text-base ${
                  lang === 'kh' ? 'font-khmer' : 'font-serif italic'
                }`}
              >
                {lang === 'kh'
                  ? filteredPhotos[lightboxIndex].titleKh
                  : filteredPhotos[lightboxIndex].titleEn}{' '}
                <span className="text-[#D5B77A] ml-2 not-italic text-xs">
                  ({lightboxIndex + 1} / {filteredPhotos.length})
                </span>
              </p>
            </motion.div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) => (prev + 1) % filteredPhotos.length);
              }}
              className="absolute right-3 sm:right-8 z-20 p-3 border border-[#D5B77A]/60 bg-[#34291F]/80 text-[#F8F4EC] hover:bg-[#D5B77A] hover:text-[#34291F] transition-colors"
              aria-label="Next Image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default GallerySection;
