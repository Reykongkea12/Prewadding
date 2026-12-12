import React, { useEffect, useState } from 'react';

import './FallingFlowers.css';

/* Realistic transparent floral assets (public/img/flowers/).
   Weighted mix: cherry blossom / jasmine / rose petal / ivory petal. */
const ASSETS = [
  { src: '/img/flowers/cherry-blossom.svg', min: 20, max: 30, weight: 0.3 },
  { src: '/img/flowers/jasmine.svg', min: 16, max: 24, weight: 0.2 },
  { src: '/img/flowers/rose-petal.svg', min: 18, max: 27, weight: 0.3 },
  { src: '/img/flowers/ivory-petal.svg', min: 18, max: 27, weight: 0.2 },
];

const rand = (min, max) => min + Math.random() * (max - min);

function pickAsset() {
  let roll = Math.random();
  for (const asset of ASSETS) {
    if (roll < asset.weight) return asset;
    roll -= asset.weight;
  }
  return ASSETS[ASSETS.length - 1];
}

function flowerCount() {
  if (typeof window === 'undefined') return 38;
  return window.innerWidth < 640 ? 18 : 38;
}

function createFlowers(count) {
  return Array.from({ length: count }, (_, index) => {
    const asset = pickAsset();
    const depth = Math.random();
    const duration = rand(8, 16);
    const spin = (Math.random() > 0.5 ? 1 : -1) * rand(180, 360);
    return {
      id: index,
      src: asset.src,
      left: rand(-2, 102),
      size: rand(asset.min, asset.max) * (0.75 + depth * 0.45),
      duration,
      delay: -rand(0, duration),
      sway: rand(14, 48),
      rotation: rand(0, 360),
      spin25: spin * 0.25,
      spin50: spin * 0.5,
      spin75: spin * 0.75,
      fullSpin: spin,
      opacity: 0.5 + depth * 0.45,
    };
  });
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Luxury romantic falling flowers — HOME PAGE ONLY (rendered by WeddingSite).
 * Realistic transparent SVG blossoms/petals with gradients and soft shadows,
 * looping continuously; motion is CSS-only so there are no re-renders.
 */
export default function FallingFlowers() {
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [flowers] = useState(() => createFlowers(flowerCount()));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReducedMotion(event.matches);
    if (typeof query.addEventListener === 'function') query.addEventListener('change', onChange);
    else if (typeof query.addListener === 'function') query.addListener(onChange);
    return () => {
      if (typeof query.removeEventListener === 'function') query.removeEventListener('change', onChange);
      else if (typeof query.removeListener === 'function') query.removeListener(onChange);
    };
  }, []);

  if (reducedMotion) return null;

  return (
    <div className="falling-flowers" aria-hidden="true">
      {flowers.map((flower) => (
        <span
          key={flower.id}
          className="falling-flower"
          style={{
            left: `${flower.left}%`,
            width: `${flower.size}px`,
            height: `${flower.size}px`,
            '--flower-duration': `${flower.duration}s`,
            '--flower-delay': `${flower.delay}s`,
            '--flower-sway': `${flower.sway}px`,
            '--flower-rotation': `${flower.rotation}deg`,
            '--flower-spin25': `${flower.spin25}deg`,
            '--flower-spin50': `${flower.spin50}deg`,
            '--flower-spin75': `${flower.spin75}deg`,
            '--flower-spin': `${flower.fullSpin}deg`,
            '--flower-opacity': flower.opacity,
          }}
        >
          <img className="falling-flower__img" src={flower.src} alt="" draggable={false} />
        </span>
      ))}
    </div>
  );
}
