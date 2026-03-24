"use client";
 
/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║              IMPERIAL MEME SHRINE — app/page.tsx                ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  File structure required inside /public:                        ║
 * ║                                                                  ║
 * ║  /public/images/jokowi-kaget.gif  ← default meme image          ║
 * ║  /public/images/jokowi-lawan.gif  ← easter egg meme image       ║
 * ║  /public/images/prabowo.gif       ← sidebar cameo image         ║
 * ║                                                                  ║
 * ║  /public/audio/kaget.mp3          ← plays on normal click       ║
 * ║  /public/audio/lawan.mp3          ← plays on easter egg         ║
 * ║  /public/audio/hidup-jokowi.mp3   ← plays 0.3s after easter egg ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */
 
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimation,
  Variants,
} from "framer-motion";
 
// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────
const STORAGE_KEY = "imperial_shrine_click_count";
const EASTER_EGG_INTERVAL = 10; // setiap kelipatan 10
const EASTER_EGG_DURATION = 4000; // 4 seconds
 
// ─────────────────────────────────────────────
// Framer Motion Variants
// ─────────────────────────────────────────────
 
/** Quick shake + scale-up on every normal click */
const shakeVariants: Variants = {
  idle: { rotate: 0, scale: 1 },
  shake: {
    rotate: [-3, 5, -5, 4, -3, 0],
    scale: [1, 1.07, 1.07, 1.04, 1],
    transition: { duration: 0.45, ease: "easeInOut" },
  },
};
 
/** Prabowo cameo slides in from the right */
const cameoVariants: Variants = {
  hidden: { x: "100%", opacity: 0 },
  visible: {
    x: 0,
    opacity: 1,
    transition: { delay: 0.3, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    x: "100%",
    opacity: 0,
    transition: { duration: 0.4, ease: "easeIn" },
  },
};
 
/** Whole shrine fades + drifts up on mount */
const shrineVariants: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
  },
};
 
/** Counter number pop on change */
const counterVariants: Variants = {
  pop: { scale: [1, 1.35, 1], transition: { duration: 0.3 } },
};
 
// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
 
/**
 * Safely play an audio file.
 * Resets src each time to allow rapid re-triggering.
 */
function playAudio(ref: React.RefObject<HTMLAudioElement | null>) {
  const audio = ref.current;
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
    audio.play().catch(() => {
      /* Silently swallow autoplay-policy errors */
    });
  } catch {
    /* Silently swallow any other errors */
  }
}
 
// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
 
export default function ImperialMemeShrine() {
  // ── Hydration-safe state ──────────────────
  const [isMounted, setIsMounted] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [isEasterEgg, setIsEasterEgg] = useState(false);
 
  // ── Animation controls ────────────────────
  const frameControls = useAnimation();
  const counterControls = useAnimation();
 
  // ── Audio refs ────────────────────────────
  const kagetAudioRef = useRef<HTMLAudioElement>(null);
  const lawanAudioRef = useRef<HTMLAudioElement>(null);
  const prabowoAudioRef = useRef<HTMLAudioElement>(null);
 
  // ── Easter egg timeout ref ────────────────
  const easterEggTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prabowoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
 
  // ─────────────────────────────────────────
  // Mount: read localStorage AFTER hydration
  // ─────────────────────────────────────────
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed)) setClickCount(parsed);
    }
    setIsMounted(true);
  }, []);
 
  // ─────────────────────────────────────────
  // Persist clickCount to localStorage
  // ─────────────────────────────────────────
  useEffect(() => {
    if (!isMounted) return;
    localStorage.setItem(STORAGE_KEY, String(clickCount));
  }, [clickCount, isMounted]);
 
  // ─────────────────────────────────────────
  // Cleanup Easter Egg timer on unmount
  // ─────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (easterEggTimerRef.current) clearTimeout(easterEggTimerRef.current);
      if (prabowoTimerRef.current) clearTimeout(prabowoTimerRef.current);
    };
  }, []);
 
  // ─────────────────────────────────────────
  // Main click handler
  // ─────────────────────────────────────────
  const handleButtonClick = async () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);
 
    // Counter pop animation
    counterControls.start("pop");
 
    // Check Easter Egg condition BEFORE state update propagation
    if (newCount % EASTER_EGG_INTERVAL === 0 && newCount > 0) {
      // ── Easter Egg path ──
      if (easterEggTimerRef.current) clearTimeout(easterEggTimerRef.current);
      if (prabowoTimerRef.current) clearTimeout(prabowoTimerRef.current);
      
      setIsEasterEgg(true);
 
      // Stop kaget audio, play lawan
      if (kagetAudioRef.current) {
        kagetAudioRef.current.pause();
        kagetAudioRef.current.currentTime = 0;
      }
      playAudio(lawanAudioRef);
      
      // Play Prabowo audio exactly when the cameo slides in (0.3s delay)
      prabowoTimerRef.current = setTimeout(() => {
        playAudio(prabowoAudioRef);
      }, 300);
 
      // Full dramatic shake for easter egg
      frameControls.start({
        rotate: [-6, 8, -8, 6, -4, 4, 0],
        scale: [1, 1.12, 1.12, 1.08, 1.05, 1],
        transition: { duration: 0.7, ease: "easeInOut" },
      });
 
      // Auto-reset after 4 seconds
      easterEggTimerRef.current = setTimeout(() => {
        setIsEasterEgg(false);
      }, EASTER_EGG_DURATION);
    } else {
      // ── Normal click path ──
      playAudio(kagetAudioRef);
 
      frameControls.start({
        rotate: [-3, 5, -5, 4, -3, 0],
        scale: [1, 1.07, 1.07, 1.04, 1],
        transition: { duration: 0.45, ease: "easeInOut" },
      });
    }
  };
 
  // ─────────────────────────────────────────
  // Render: avoid hydration mismatch by
  // rendering a skeleton until mounted
  // ─────────────────────────────────────────
  return (
    <>
      {/* ── Hidden Audio Elements ─────────────────────────── */}
      {/* These are always rendered so the ref is ready */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={kagetAudioRef} src="/audio/jokowi-kaget.mp3" preload="auto" />
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={lawanAudioRef} src="/audio/jokowi-saya-akan-lawan.mp3" preload="auto" />
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={prabowoAudioRef} src="/audio/hidup-jokowi.mp3" preload="auto" />
 
      {/* ── Root Container ────────────────────────────────── */}
      <main
        className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-neutral-950"
        style={{
          // Subtle radial glow at center for depth
          background:
            "radial-gradient(ellipse 80% 60% at 50% 50%, #1a1408 0%, #0a0a0a 70%, #050505 100%)",
        }}
      >
        {/* ── Decorative grain overlay ─────────────────────── */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
            backgroundRepeat: "repeat",
            backgroundSize: "128px 128px",
          }}
        />
 
        {/* ── Ornamental top border ─────────────────────────── */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, #D4AF37 20%, #F5E27D 50%, #D4AF37 80%, transparent)",
          }}
        />
 
        {/* ── Corner ornaments ─────────────────────────────── */}
        {["top-4 left-4", "top-4 right-4", "bottom-4 left-4", "bottom-4 right-4"].map(
          (pos, i) => (
            <svg
              key={i}
              aria-hidden="true"
              className={`absolute ${pos} h-10 w-10 opacity-40`}
              style={{
                transform: `rotate(${i * 90}deg)`,
                color: "#D4AF37",
              }}
              viewBox="0 0 40 40"
              fill="none"
            >
              <path
                d="M2 2 L2 14 M2 2 L14 2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M2 8 L8 2"
                stroke="currentColor"
                strokeWidth="0.75"
                strokeLinecap="round"
                opacity="0.6"
              />
            </svg>
          )
        )}
 
        {/* ── Main Shrine Content ───────────────────────────── */}
        <motion.div
          className="relative z-10 flex flex-col items-center gap-8 px-6 py-10"
          variants={shrineVariants}
          initial="hidden"
          animate="visible"
        >
          {/* ── Title ─────────────────────────────────────── */}
          <div className="flex flex-col items-center gap-1">
            {/* Decorative line above */}
            <div className="flex items-center gap-3 mb-1">
              <div
                className="h-px w-16 opacity-60"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, #D4AF37)",
                }}
              />
              <svg
                className="h-3 w-3 opacity-80"
                viewBox="0 0 12 12"
                fill="#D4AF37"
              >
                <polygon points="6,1 7.5,4.5 11,5.2 8.5,7.5 9.2,11 6,9.2 2.8,11 3.5,7.5 1,5.2 4.5,4.5" />
              </svg>
              <div
                className="h-px w-16 opacity-60"
                style={{
                  background:
                    "linear-gradient(90deg, #D4AF37, transparent)",
                }}
              />
            </div>
 
            <h1
              className="text-center text-3xl font-bold tracking-[0.25em] uppercase"
              style={{
                fontFamily: "'Cinzel', 'Playfair Display', Georgia, serif",
                color: "#D4AF37",
                textShadow:
                  "0 0 30px rgba(212,175,55,0.4), 0 0 60px rgba(212,175,55,0.15)",
              }}
            >
              Raja Solo
            </h1>
            <p
              className="text-center text-xs tracking-[0.35em] uppercase opacity-60"
              style={{
                fontFamily: "'Cinzel', 'Playfair Display', Georgia, serif",
                color: "#D4AF37",
              }}
            >
              Imperial Shrine of Sacred Absurdity
            </p>
          </div>
 
          {/* ── Ornate Picture Frame ──────────────────────── */}
          <div className="relative">
            {/* Outer glow ring */}
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-sm opacity-30 blur-xl"
              style={{
                background:
                  "radial-gradient(ellipse, #D4AF37 0%, transparent 70%)",
              }}
            />
 
            {/* Frame border — multi-layer for ornate look */}
            <div
              className="relative p-[3px]"
              style={{
                background:
                  "linear-gradient(135deg, #F5E27D, #A0832A, #D4AF37, #7A5C1E, #D4AF37, #F5E27D)",
                boxShadow:
                  "0 0 0 1px rgba(212,175,55,0.15), 0 8px 40px rgba(0,0,0,0.8), inset 0 1px 0 rgba(245,226,125,0.5)",
              }}
            >
              <div
                className="p-[6px]"
                style={{ background: "#0a0800" }}
              >
                <div
                  className="p-[2px]"
                  style={{
                    background:
                      "linear-gradient(135deg, #7A5C1E, #D4AF37, #A0832A, #F5E27D)",
                  }}
                >
                  {/* The meme image */}
                  <motion.div
                    animate={frameControls}
                    className="relative block overflow-hidden"
                    style={{ width: 320, height: 320 }}
                  >
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={isEasterEgg ? "easter" : "normal"}
                        src={
                          isEasterEgg
                            ? "/images/jokowi-lawan.gif"
                            : "/images/jokowi-kaget.gif"
                        }
                        alt={
                          isEasterEgg
                            ? "SAYA LAWAN!"
                            : "Jokowi Kaget"
                        }
                        className="h-full w-full object-cover"
                        draggable={false}
                        initial={{ opacity: 0, scale: 1.06 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                      />
                    </AnimatePresence>
 
                    {/* Easter egg gold flash overlay */}
                    <AnimatePresence>
                      {isEasterEgg && (
                        <motion.div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              "radial-gradient(ellipse, rgba(212,175,55,0.25) 0%, transparent 70%)",
                          }}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 1, 0.4] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.5 }}
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>
                </div>
              </div>
            </div>
 
            {/* Frame corner rosettes */}
            {["top-[-6px] left-[-6px]", "top-[-6px] right-[-6px]", "bottom-[-6px] left-[-6px]", "bottom-[-6px] right-[-6px]"].map(
              (pos, i) => (
                <div
                  key={i}
                  aria-hidden="true"
                  className={`absolute ${pos} h-4 w-4 rounded-full`}
                  style={{
                    background:
                      "radial-gradient(circle, #F5E27D 20%, #A0832A 60%, #7A5C1E 100%)",
                    boxShadow: "0 0 6px rgba(212,175,55,0.6)",
                  }}
                />
              )
            )}
 
            {/* Easter Egg label */}
            <AnimatePresence>
              {isEasterEgg && (
                <motion.div
                  className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm px-3 py-1 text-xs font-bold uppercase tracking-widest"
                  style={{
                    fontFamily:
                      "'Cinzel', 'Playfair Display', Georgia, serif",
                    color: "#0a0800",
                    background:
                      "linear-gradient(90deg, #F5E27D, #D4AF37, #F5E27D)",
                    boxShadow: "0 0 20px rgba(212,175,55,0.7)",
                  }}
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.9 }}
                  transition={{ duration: 0.35 }}
                >
                  ✦ Wahyu Turun ✦
                </motion.div>
              )}
            </AnimatePresence>
          </div>
 
          {/* ── Grand Button ─────────────────────────────── */}
          <motion.button
            onClick={handleButtonClick}
            className="group relative overflow-hidden px-10 py-3 text-sm font-bold uppercase tracking-[0.3em]"
            style={{
              fontFamily: "'Cinzel', 'Playfair Display', Georgia, serif",
              color: "#0a0800",
              background:
                "linear-gradient(135deg, #F5E27D 0%, #D4AF37 40%, #A0832A 70%, #D4AF37 100%)",
              boxShadow:
                "0 0 0 1px rgba(212,175,55,0.3), 0 4px 20px rgba(0,0,0,0.6), 0 0 30px rgba(212,175,55,0.15)",
            }}
            whileHover={{
              scale: 1.04,
              boxShadow:
                "0 0 0 1px rgba(212,175,55,0.6), 0 6px 30px rgba(0,0,0,0.7), 0 0 50px rgba(212,175,55,0.35)",
            }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            {/* shimmer sweep on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full skew-x-12 bg-white/20 transition-transform duration-700 group-hover:translate-x-[200%]"
            />
            Beri Kejutan
          </motion.button>
 
          {/* ── Click Counter ─────────────────────────────── */}
          <div className="flex flex-col items-center gap-1">
            {/* Decorative divider */}
            <div className="flex items-center gap-2 opacity-40">
              <div
                className="h-px w-10"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, #D4AF37)",
                }}
              />
              <div
                className="h-1 w-1 rotate-45"
                style={{ background: "#D4AF37" }}
              />
              <div
                className="h-px w-10"
                style={{
                  background:
                    "linear-gradient(90deg, #D4AF37, transparent)",
                }}
              />
            </div>
 
            <p
              className="text-center text-sm tracking-wider opacity-70"
              style={{
                fontFamily:
                  "'Cinzel', 'Playfair Display', Georgia, serif",
                color: "#D4AF37",
              }}
            >
              Telah Terkaget Sebanyak
            </p>
 
            {/* Animated number */}
            <motion.span
              key={clickCount}
              variants={counterVariants}
              animate={counterControls}
              className="text-4xl font-bold"
              style={{
                fontFamily:
                  "'Cinzel', 'Playfair Display', Georgia, serif",
                color: "#D4AF37",
                textShadow:
                  "0 0 20px rgba(212,175,55,0.5), 0 0 40px rgba(212,175,55,0.2)",
                // Only show the real value after hydration to avoid mismatch
                opacity: isMounted ? 1 : 0,
              }}
            >
              {isMounted ? clickCount.toLocaleString("id-ID") : "—"}
            </motion.span>
 
            <p
              className="text-center text-sm tracking-wider opacity-70"
              style={{
                fontFamily:
                  "'Cinzel', 'Playfair Display', Georgia, serif",
                color: "#D4AF37",
              }}
            >
              Kali
            </p>
          </div>
 
          {/* ── Easter Egg hint ───────────────────────────── */}
          <p
            className="text-center text-[10px] tracking-[0.2em] uppercase opacity-25"
            style={{
              fontFamily:
                "'Cinzel', 'Playfair Display', Georgia, serif",
              color: "#D4AF37",
            }}
          >
            Wahyu turun setiap 10 klik
          </p>
        </motion.div>
 
        {/* ── Prabowo Cameo Sidebar ─────────────────────────── */}
        <AnimatePresence>
          {isEasterEgg && (
            <motion.div
              className="fixed bottom-0 right-0 z-50 pointer-events-none"
              variants={cameoVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <img
                src="/images/prabowo.gif"
                alt="Prabowo Cameo"
                draggable={false}
                className="h-auto w-48 object-contain drop-shadow-[0_0_30px_rgba(212,175,55,0.5)] sm:w-64"
              />
              {/* Gold glow behind cameo */}
              <div
                aria-hidden="true"
                className="absolute bottom-0 right-0 h-full w-full -z-10 blur-2xl opacity-30"
                style={{
                  background:
                    "radial-gradient(ellipse at bottom right, #D4AF37, transparent 70%)",
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
 
        {/* ── Ornamental bottom border ──────────────────────── */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, #D4AF37 20%, #F5E27D 50%, #D4AF37 80%, transparent)",
          }}
        />
      </main>
 
      {/* ── Google Fonts import (Cinzel) ──────────────────── */}
      {/* Add this to your app/layout.tsx <head> instead for production: */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap');
      `}</style>
    </>
  );
}