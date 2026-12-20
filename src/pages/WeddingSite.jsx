import React, { useState } from 'react';
import { MotionConfig } from 'framer-motion';

import AnimatedInvitation from '../components/ui/AnimatedInvitation';
import MusicPlayer from '../components/ui/MusicPlayer';
import Navbar from '../components/layout/Navbar';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import Footer from '../components/layout/Footer';

import HeroSection from '../components/sections/HeroSection';
import CountdownSection from '../components/sections/CountdownSection';
import LoveStorySection from '../components/sections/LoveStorySection';
import GallerySection from '../components/sections/GallerySection';
import WeddingDetailsSection from '../components/sections/WeddingDetailsSection';
import LocationSection from '../components/sections/LocationSection';
import RSVPSection from '../components/sections/RSVPSection';

/** The public wedding site at "/" (unchanged behaviour). */
export default function WeddingSite() {
  const [lang, setLang] = useState('en');
  const [invitationOpen, setInvitationOpen] = useState(true);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8F4EC] text-[#34291F] selection:bg-[#D5B77A] selection:text-[#34291F]">
        <AnimatedInvitation
          isOpen={invitationOpen}
          onComplete={() => setInvitationOpen(false)}
          lang={lang}
          setLang={setLang}
          showFlowers
        />

        <Navbar
          lang={lang}
          setLang={setLang}
          onOpenInvitation={() => setInvitationOpen(true)}
          luxury
        />

        <main>
          <HeroSection lang={lang} luxury />
          <CountdownSection lang={lang} />
          <LoveStorySection lang={lang} />
          <GallerySection lang={lang} />
          <WeddingDetailsSection lang={lang} />
          <LocationSection lang={lang} />
          <RSVPSection lang={lang} />
        </main>

        <MusicPlayer lang={lang} />
        <Footer lang={lang} />
        <MobileBottomNav lang={lang} />
      </div>
    </MotionConfig>
  );
}
