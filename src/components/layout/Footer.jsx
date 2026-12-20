import React from 'react';

import { UI_TEXT } from '../../data/uiText';
import { KhmerLotusMotif, AngkorSilhouetteDivider } from '../ornaments/KhmerOrnaments';

const Footer = ({ lang }) => {
  const t = UI_TEXT[lang];
  return (
    <footer className="bottom-nav-offset bg-[#34291F] text-[#F8F4EC] pt-16 px-4 sm:px-6 border-t border-[#D5B77A]/40">
      <div className="max-w-4xl mx-auto text-center">
        <KhmerLotusMotif className="w-14 h-9 mx-auto mb-6 text-[#D5B77A]" />
        <p className="font-khmer text-lg sm:text-xl text-[#D5B77A] mb-3 leading-relaxed">
          {t.footer.thankYouKh}
        </p>
        <p className="font-serif italic text-sm sm:text-base text-[#F8F4EC]/85 mb-8 max-w-xl mx-auto">
          {t.footer.thankYouEn}
        </p>
        <AngkorSilhouetteDivider className="w-56 sm:w-72 mx-auto my-6 text-[#D5B77A]" />
        <p className={`text-xs text-[#F8F4EC]/60 ${lang === 'kh' ? 'font-khmer' : ''}`}>
          {t.footer.copyright}
        </p>
      </div>
    </footer>
  );
};

export default Footer;
