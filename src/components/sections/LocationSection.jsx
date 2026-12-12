import React from 'react';
import { MapPin, ExternalLink } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';
import { UI_TEXT } from '../../data/uiText';
import { KhmerLotusMotif } from '../ornaments/KhmerOrnaments';

const LocationSection = ({ lang }) => {
  const t = UI_TEXT[lang];

  // Interactive OpenStreetMap centered on the venue coordinates from
  // COUPLE_CONFIG. Falls back to the prebuilt embed URL if coordinates
  // are missing from the config.
  const { latitude, longitude, googleMapsEmbedUrl } = COUPLE_CONFIG.venue;
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude);
  const fmt = (value) => Number(value.toFixed(6));
  // Viewport spans ~870m (matching the Google Maps venue link), marker centered.
  const mapEmbedUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${fmt(longitude - 0.004)}%2C${fmt(latitude - 0.0025)}%2C${fmt(longitude + 0.004)}%2C${fmt(latitude + 0.0025)}&layer=mapnik&marker=${fmt(latitude)}%2C${fmt(longitude)}`
    : googleMapsEmbedUrl;

  return (
    <section id="location" className="py-20 sm:py-28 px-4 sm:px-6 bg-[#FFFFFF] border-t border-[#D5B77A]/30">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p
            className={`text-xs tracking-[0.25em] uppercase text-[#8C6B43] mb-2 ${
              lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
            }`}
          >
            {t.location.eyebrow}
          </p>
          <h2
            className={`font-serif text-3xl sm:text-5xl text-[#34291F] ${
              lang === 'kh' ? 'font-khmer leading-relaxed' : ''
            }`}
          >
            {t.location.title}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          <div className="bg-[#F8F4EC] border border-[#D5B77A] p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <KhmerLotusMotif className="w-12 h-8 text-[#8C6B43] mb-5" />
              <h3 className="font-serif text-2xl text-[#34291F] mb-2">
                {COUPLE_CONFIG.venue.nameEn}
              </h3>
              <p className="font-khmer text-base text-[#8C6B43] mb-6 leading-relaxed">
                {COUPLE_CONFIG.venue.nameKh}
              </p>

              <div className="space-y-3 text-sm text-[#34291F]/85 border-t border-[#D5B77A]/40 pt-6">
                <p className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#8C6B43] shrink-0 mt-0.5" />
                  <span>{COUPLE_CONFIG.venue.addressEn}</span>
                </p>
                <p className="font-khmer pl-8 text-[#8C6B43] leading-loose">
                  {COUPLE_CONFIG.venue.addressKh}
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#D5B77A]/40">
              <a
                href={COUPLE_CONFIG.venue.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full inline-flex items-center justify-center gap-2 bg-[#34291F] text-[#F8F4EC] border border-[#D5B77A] px-6 py-3.5 text-xs tracking-[0.18em] uppercase hover:bg-[#8C6B43] transition-colors ${
                  lang === 'kh' ? 'font-khmer tracking-normal text-sm' : ''
                }`}
              >
                <span>{t.location.directionsBtn}</span>
                <ExternalLink className="w-4 h-4 text-[#D5B77A]" />
              </a>
              <p
                className={`mt-3 text-[11px] text-[#34291F]/65 ${
                  lang === 'kh' ? 'font-khmer leading-relaxed' : ''
                }`}
              >
                {t.location.mapNote}
              </p>
            </div>
          </div>

          <div className="border border-[#D5B77A] bg-[#F8F4EC] p-2 sm:p-3 flex flex-col overflow-hidden min-h-[320px] md:min-h-0">
            <div className="relative flex-1 min-h-[290px] md:min-h-0 border border-[#D5B77A]/50">
              <iframe
                title="Wedding Venue Map"
                src={mapEmbedUrl}
                className="absolute inset-0 w-full h-full border-0 grayscale-[20%] contrast-[95%]"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LocationSection;
