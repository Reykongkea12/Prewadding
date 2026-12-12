import React from 'react';

export const KhmerLotusMotif = ({ className = 'w-12 h-8 text-[#D5B77A]' }) => (
  <svg
    viewBox="0 0 120 72"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M60 6C65 20 69 34 60 52C51 34 55 20 60 6Z"
      stroke="currentColor"
      strokeWidth="1.5"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <path
      d="M60 52C47 44 41 29 44 16C52 24 57 37 60 52Z"
      stroke="currentColor"
      strokeWidth="1.4"
      fill="currentColor"
      fillOpacity="0.08"
    />
    <path
      d="M60 52C73 44 79 29 76 16C68 24 63 37 60 52Z"
      stroke="currentColor"
      strokeWidth="1.4"
      fill="currentColor"
      fillOpacity="0.08"
    />
    <path
      d="M60 54C42 52 29 41 26 28C37 31 49 41 60 54Z"
      stroke="currentColor"
      strokeWidth="1.3"
    />
    <path
      d="M60 54C78 52 91 41 94 28C83 31 71 41 60 54Z"
      stroke="currentColor"
      strokeWidth="1.3"
    />
    <path
      d="M16 58C32 58 46 62 60 62C74 62 88 58 104 58"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <circle cx="60" cy="65" r="2" fill="currentColor" />
    <circle cx="48" cy="63.5" r="1.2" fill="currentColor" />
    <circle cx="72" cy="63.5" r="1.2" fill="currentColor" />
  </svg>
);

export const AngkorSilhouetteDivider = ({ className = 'w-full max-w-md mx-auto text-[#D5B77A]' }) => (
  <svg
    viewBox="0 0 400 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <line x1="12" y1="34" x2="152" y2="34" stroke="currentColor" strokeWidth="1" strokeOpacity="0.55" />
    <line x1="248" y1="34" x2="388" y2="34" stroke="currentColor" strokeWidth="1" strokeOpacity="0.55" />
    <path
      d="M158 34V27L163 23L167 27V34M171 34V22L177 16L183 22V34M188 34V17L200 6L212 17V34M217 34V22L223 16L229 22V34M233 34V27L237 23L242 27V34"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <circle cx="200" cy="24" r="2" fill="currentColor" />
    <circle cx="144" cy="34" r="1.8" fill="currentColor" />
    <circle cx="256" cy="34" r="1.8" fill="currentColor" />
  </svg>
);

export const AngkorWatWatermark = ({ className = 'w-full h-auto' }) => (
  <svg viewBox="0 0 900 320" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="angkorWatermarkGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#C9A86A" stopOpacity="0.55" />
        <stop offset="55%" stopColor="#8C6B43" stopOpacity="0.38" />
        <stop offset="100%" stopColor="#5C4632" stopOpacity="0.28" />
      </linearGradient>
    </defs>
    <g fill="url(#angkorWatermarkGold)">
      <rect x="30" y="282" width="840" height="18" />
      <rect x="80" y="266" width="740" height="16" />
      <rect x="130" y="250" width="640" height="16" />
      <path d="M180 250 L720 250 L690 224 L210 224 Z" />
      <path d="M396 250 H504 L496 226 L490 200 L484 174 L478 148 L471 122 L463 98 L450 54 L437 98 L429 122 L422 148 L416 174 L410 200 L404 226 Z" />
      <path d="M261 250 H349 L342 228 L336 204 L330 180 L324 156 L317 132 L305 108 L293 132 L286 156 L280 180 L274 204 L267 228 Z" />
      <path d="M551 250 H639 L632 228 L626 204 L620 180 L614 156 L607 132 L595 108 L583 132 L576 156 L570 180 L564 204 L557 228 Z" />
      <path d="M157 250 H233 L227 230 L221 208 L215 186 L209 164 L195 140 L181 164 L175 186 L169 208 L163 230 Z" />
      <path d="M667 250 H743 L737 230 L731 208 L725 186 L719 164 L705 140 L691 164 L685 186 L679 208 L673 230 Z" />
      <path d="M230 250 H270 L266 232 L260 214 L250 196 L240 214 L234 232 Z" />
      <path d="M630 250 H670 L666 232 L660 214 L650 196 L640 214 L634 232 Z" />
      <circle cx="450" cy="48" r="6" />
      <circle cx="305" cy="102" r="4" />
      <circle cx="595" cy="102" r="4" />
    </g>
  </svg>
);

export const KbachCornerOrnament = ({ className = '' }) => (
  <svg
    viewBox="0 0 96 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M6 90V18C6 11.3726 11.3726 6 18 6H90"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path
      d="M14 82V22C14 17.5817 17.5817 14 22 14H82"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeOpacity="0.6"
    />
    <path
      d="M22 46C22 31 31 22 46 22C38 26 34 32 34 40C34 44 31 46 27 46C24 46 22 44 22 41"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <circle cx="14" cy="14" r="2.2" fill="currentColor" />
  </svg>
);
