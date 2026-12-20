import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Play, Pause } from 'lucide-react';

import { COUPLE_CONFIG } from '../../data/coupleConfig';

/**
 * Floating background music player (YouTube IFrame API).
 * - Auto-starts when the guest joins: browsers block sound before any
 *   interaction, so playback begins on the first tap/click/keypress
 *   (e.g. opening the invitation envelope), or immediately if allowed.
 * - Once the guest pauses manually, autoplay never overrides them.
 * - Video ID comes from COUPLE_CONFIG.musicUrl.
 */
const MusicPlayer = ({ lang }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [ready, setReady] = useState(false);
  const playerRef = useRef(null);
  const containerRef = useRef(null);
  const playingRef = useRef(false);
  const userStoppedRef = useRef(false);
  const startedRef = useRef(false);
  const interactedRef = useRef(false);
  const youtubeVideoId = COUPLE_CONFIG.musicUrl;

  useEffect(() => {
    const initPlayer = () => {
      if (!containerRef.current || playerRef.current) return;
      playerRef.current = new window.YT.Player(containerRef.current, {
        height: '0',
        width: '0',
        videoId: youtubeVideoId,
        playerVars: {
          autoplay: 1,
          loop: 1,
          playlist: youtubeVideoId,
          controls: 0,
          disablekb: 1,
          playsinline: 1,
        },
        events: {
          onReady: (event) => {
            setReady(true);
            if (userStoppedRef.current) return;
            try {
              // Guest already tapped/clicked before the player loaded:
              // start unmuted right away.
              if (interactedRef.current) event.target.unMute();
              event.target.playVideo();
            } catch {
              /* playback will start on the first interaction below */
            }
          },
          onStateChange: (e) => {
            if (e.data === window.YT.PlayerState.PLAYING) {
              playingRef.current = true;
              startedRef.current = true;
              setIsPlaying(true);
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              playingRef.current = false;
              setIsPlaying(false);
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof previous === 'function') previous();
        initPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
    }

    return () => {
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        playerRef.current.destroy();
      }
      playerRef.current = null;
    };
  }, [youtubeVideoId]);

  // Remember the guest's first interaction even before the player is ready,
  // and start the song on the first tap/click/keypress after joining
  // (for example when they open the invitation envelope).
  useEffect(() => {
    const markInteracted = () => {
      interactedRef.current = true;
    };
    window.addEventListener('pointerdown', markInteracted, { passive: true });
    window.addEventListener('keydown', markInteracted);
    return () => {
      window.removeEventListener('pointerdown', markInteracted);
      window.removeEventListener('keydown', markInteracted);
    };
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const startOnJoin = () => {
      interactedRef.current = true;
      if (userStoppedRef.current || startedRef.current) return;
      const player = playerRef.current;
      if (!player) return;
      try {
        player.unMute();
        player.playVideo();
        setIsMuted(false);
      } catch {
        /* player not ready yet — next interaction will retry */
      }
    };
    const events = ['pointerdown', 'click', 'keydown', 'touchend'];
    events.forEach((eventName) => window.addEventListener(eventName, startOnJoin, { passive: true }));
    return () => {
      events.forEach((eventName) => window.removeEventListener(eventName, startOnJoin));
    };
  }, [ready]);

  const togglePlay = () => {
    if (!ready || !playerRef.current) return;
    startedRef.current = true;
    if (playingRef.current) {
      userStoppedRef.current = true;
      playerRef.current.pauseVideo();
    } else {
      userStoppedRef.current = false;
      playerRef.current.playVideo();
    }
  };

  const toggleMute = () => {
    if (!ready || !playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute();
      setIsMuted(false);
    } else {
      playerRef.current.mute();
      setIsMuted(true);
    }
  };

  return (
    <div className="bottom-nav-above fixed right-5 z-40 flex items-center gap-2 bg-[#34291F]/95 text-[#F8F4EC] border border-[#D5B77A] px-3.5 py-2.5 shadow-xl backdrop-blur-md">
      <div ref={containerRef} className="hidden" aria-hidden="true" />

      <button
        type="button"
        onClick={togglePlay}
        disabled={!ready}
        className="w-8 h-8 flex items-center justify-center bg-[#D5B77A] text-[#34291F] hover:bg-[#FFFFFF] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label={isPlaying ? 'Pause Music' : 'Play Music'}
      >
        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <div className="hidden sm:flex flex-col pr-2 max-w-[160px]">
        <span
          className={`text-[11px] text-[#D5B77A] truncate ${
            lang === 'kh' ? 'font-khmer' : 'font-serif italic'
          }`}
        >
          {COUPLE_CONFIG.musicTitle[lang]}
        </span>
        <div className="flex items-end gap-0.5 h-2.5 mt-1" aria-hidden="true">
          {[0.4, 0.9, 0.6, 1, 0.5].map((h, i) => (
            <motion.span
              key={i}
              animate={isPlaying && !isMuted ? { scaleY: [0.3, h, 0.3] } : { scaleY: 0.25 }}
              transition={{ duration: 0.7 + i * 0.12, repeat: Infinity }}
              style={{ originY: 1 }}
              className="w-0.5 h-full bg-[#D5B77A]"
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={toggleMute}
        disabled={!ready}
        className="p-1.5 text-[#D5B77A] hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label={isMuted ? 'Unmute' : 'Mute'}
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </div>
  );
};

export default MusicPlayer;
