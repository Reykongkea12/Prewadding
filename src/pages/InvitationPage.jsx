import React from 'react';

import Navbar from '../components/layout/Navbar';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import Footer from '../components/layout/Footer';
import MusicPlayer from '../components/ui/MusicPlayer';
import HeroSection from '../components/sections/HeroSection';
import CountdownSection from '../components/sections/CountdownSection';
import LoveStorySection from '../components/sections/LoveStorySection';
import GallerySection from '../components/sections/GallerySection';
import WeddingDetailsSection from '../components/sections/WeddingDetailsSection';
import LocationSection from '../components/sections/LocationSection';
import RSVPSection from '../components/sections/RSVPSection';
import WishSection from '../components/sections/WishSection';

/**
 * The full wedding page for a known guest.
 * Same sections as the public site, but RSVPs and wishes are saved in
 * Firestore under this guest's invitationId.
 */
export default function InvitationPage({ guest, lang, setLang, onOpenInvitation, onRsvpSubmitted }) {
  return (
    <>
      <Navbar lang={lang} setLang={setLang} onOpenInvitation={onOpenInvitation} />

      <main>
        <HeroSection lang={lang} />
        <CountdownSection lang={lang} />
        <LoveStorySection lang={lang} />
        <GallerySection lang={lang} />
        <WeddingDetailsSection lang={lang} />
        <LocationSection lang={lang} />
        <RSVPSection lang={lang} guest={guest} onSubmitted={onRsvpSubmitted} />
        <WishSection lang={lang} guest={guest} />
      </main>

      <MusicPlayer lang={lang} />
      <Footer lang={lang} />
      <MobileBottomNav lang={lang} />
    </>
  );
}
