import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import heroForestImg from "../assets/images/hero_indian_forest_1797159629905.jpg";
import conservationForestImg from "../assets/images/conservation_habitat_1797159630227.jpg";
import fieldGuideForestImg from "../assets/images/wildlife_field_guide_1797159630668.jpg";
import type { SpeciesPhotoItem } from "../utils/speciesPhotoService";

const FOREST_BACKDROP_SLIDES = [
  heroForestImg,
  conservationForestImg,
  fieldGuideForestImg,
];

interface LogoProps {
  className?: string;
  tone?: "dark" | "light" | "emerald";
}

/**
 * Refined serpentine botanical emblem in emerald & bright mint for Snake Intelligence.
 */
export function SnakeLogo({ className = "w-8 h-8", tone = "emerald" }: LogoProps) {
  const strokeMain =
    tone === "dark" ? "#0b1a12" : tone === "light" ? "#ecfdf5" : "#34d399";
  const accentPrimary = "#10b981";
  const accentHighlight = tone === "dark" ? "#040a07" : "#ecfdf5";

  return (
    <svg
      viewBox="0 0 42 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M21 2.5L36.5 11.4V29.6L21 38.5L5.5 29.6V11.4L21 2.5Z"
        fill="#07120c"
        fillOpacity="0.88"
        stroke={accentPrimary}
        strokeOpacity="0.6"
        strokeWidth="1.35"
      />
      <path
        d="M28 12.2C28 9.4 24.9 8 21.4 8C16.2 8 13 10.6 13 14.2C13 18 17 19.3 21 20.6C25 21.9 28 23.5 28 27.2C28 31 24.4 33.4 19.6 33.4C15.9 33.4 13.3 31.8 13 29.2"
        stroke={strokeMain}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M21 13L23.2 15.2L21 17.4L18.8 15.2L21 13Z"
        fill={accentPrimary}
      />
      <path
        d="M21 24L23.2 26.2L21 28.4L18.8 26.2L21 24Z"
        fill={accentPrimary}
      />
      <circle cx="28" cy="12.2" r="2" fill={accentHighlight} />
    </svg>
  );
}

/**
 * Dual slithering serpentine SVG trail placed beneath the header bar.
 */
export function HeaderSnakeTrail() {
  return (
    <svg
      className="snake-trail"
      viewBox="0 0 1200 12"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <path
        className="st-a"
        d="M0 6 Q 30 1.5, 60 6 T 120 6 T 180 6 T 240 6 T 300 6 T 360 6 T 420 6 T 480 6 T 540 6 T 600 6 T 660 6 T 720 6 T 780 6 T 840 6 T 900 6 T 960 6 T 1020 6 T 1080 6 T 1140 6 T 1200 6"
      />
      <path
        className="st-b"
        d="M0 6 Q 40 10.5, 80 6 T 160 6 T 240 6 T 320 6 T 400 6 T 480 6 T 560 6 T 640 6 T 720 6 T 800 6 T 880 6 T 960 6 T 1040 6 T 1120 6 T 1200 6"
      />
    </svg>
  );
}

/**
 * Calm hexagonal snake-scale wave loading animation using compositor-only transforms.
 */
export function ScaleLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3.5 py-5"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((index) => (
          <svg
            key={index}
            viewBox="0 0 18 24"
            className="w-4 h-5 animate-scale-wave"
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <path
              d="M9 1L17 6.5V17.5L9 23L1 17.5V6.5L9 1Z"
              fill={index % 2 === 0 ? "#10b981" : "#34d399"}
              fillOpacity={index % 2 === 0 ? "0.9" : "0.75"}
            />
            <path
              d="M9 5.5L13 9V15L9 18.5L5 15V9L9 5.5Z"
              fill="#040a07"
              fillOpacity="0.45"
            />
          </svg>
        ))}
      </div>
      <p className="font-mono text-xs tracking-wide text-[#a7f3d0]/85">{label}</p>
    </div>
  );
}

/**
 * Cinematic ambient forest backdrop with:
 * - Slowly crossfading Indian forest canopy slides
 * - Fixed hexagonal snake-scale background mesh
 * - Real HTML5 Canvas floating emerald & amber fireflies (pauses when hidden or under prefers-reduced-motion)
 */
export function ForestAmbientBackdrop({ enabled }: { enabled: boolean }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const fireflyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Slowly cycle forest canopy backgrounds every 14 seconds
  useEffect(() => {
    if (!enabled) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setSlideIndex((prev) => (prev + 1) % FOREST_BACKDROP_SLIDES.length);
    }, 14000);

    return () => window.clearInterval(timer);
  }, [enabled]);

  // Real Canvas floating fireflies with visibility pause & reduced-motion guard
  useEffect(() => {
    if (!enabled) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const canvas = fireflyCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = width < 768 ? 16 : 30;
    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.2,
      vy: 0.14 + Math.random() * 0.28,
      vxAmp: 0.16 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.8 + Math.random() * 1.4,
      amber: idx % 4 === 0,
    }));

    let rafId = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const dt = Math.min(50, now - lastTs) / 16.67;
      lastTs = now;
      const t = now / 1000;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.y -= p.vy * dt;
        p.x += Math.sin(t * 0.65 + p.phase) * p.vxAmp * dt;

        if (p.y < -18) {
          p.y = height + 18;
          p.x = Math.random() * width;
        }
        if (p.x < -18) p.x = width + 18;
        if (p.x > width + 18) p.x = -18;

        const alpha = 0.14 + 0.5 * (0.5 + 0.5 * Math.sin(t * p.pulseSpeed + p.phase));
        const glowRadius = p.r * 5.2;

        const grad = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, glowRadius);
        if (p.amber) {
          grad.addColorStop(0, `rgba(251, 191, 36, ${alpha})`);
          grad.addColorStop(0.4, `rgba(245, 158, 11, ${alpha * 0.42})`);
          grad.addColorStop(1, "rgba(245, 158, 11, 0)");
        } else {
          grad.addColorStop(0, `rgba(167, 243, 208, ${alpha})`);
          grad.addColorStop(0.4, `rgba(52, 211, 153, ${alpha * 0.42})`);
          grad.addColorStop(1, "rgba(16, 185, 129, 0)");
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [enabled]);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Deep forest black base */}
      <div className="absolute inset-0 bg-[#040a07]" />

      {/* Slowly crossfading forest photography layers */}
      {enabled &&
        FOREST_BACKDROP_SLIDES.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`snake-bg-slide absolute inset-0 w-full h-full object-cover ${
              idx === slideIndex ? "opacity-[0.12]" : "opacity-0"
            }`}
          />
        ))}

      {/* Layered atmospheric forest canopy lighting & deep readability vignette */}
      {enabled && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 50% at 84% 8%, rgba(16, 185, 129, 0.14) 0%, rgba(7, 18, 12, 0.62) 52%, rgba(4, 10, 7, 0.96) 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 52% 44% at 10% 16%, rgba(16, 185, 129, 0.08) 0%, transparent 62%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 55% 42% at 12% 88%, rgba(245, 158, 11, 0.075) 0%, transparent 65%)",
            }}
          />
        </>
      )}

      {/* Snake-scale background mesh */}
      <div id="snake-scale-mesh" className="absolute inset-0 opacity-70" />

      {/* Floating fireflies canvas */}
      {enabled && (
        <canvas
          id="firefly-canvas"
          ref={fireflyCanvasRef}
          className="absolute inset-0 w-full h-full"
        />
      )}
    </div>
  );
}

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  fallbackTitle = "Snake Intelligence",
  fallbackSubtitle,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#07120c] hex-scale-bg text-[#ecfdf5] p-4 text-center border border-[#34d399]/15 ${className}`}
        role="img"
        aria-label={alt}
      >
        <SnakeLogo className="w-9 h-9 mb-2 shrink-0" tone="emerald" />
        <span className="font-mono text-xs italic font-medium text-[#34d399] line-clamp-1">
          {fallbackTitle}
        </span>
        {fallbackSubtitle && (
          <span className="text-[10px] text-[#ecfdf5]/60 mt-1 line-clamp-2 max-w-[200px]">
            {fallbackSubtitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/**
 * Accessible click-to-zoom Lightbox for species photographs & galleries with full attribution metadata.
 */
export function SpeciesPhotoLightbox({
  photo,
  commonName,
  scientificName,
  onClose,
}: {
  photo: SpeciesPhotoItem | null;
  commonName: string;
  scientificName: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!photo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photo, onClose]);

  if (!photo) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-[#040a07]/92 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${commonName} (${scientificName}) photograph viewer`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] rounded-3xl glass-panel-elevated overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#34d399]/16 flex items-center justify-between gap-4 bg-[#07120c]/85">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#ecfdf5] truncate">
              {commonName}
            </h3>
            <p className="font-mono text-xs italic text-[#34d399] truncate">
              {scientificName} · Matched taxon: {photo.matchedTaxon}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photograph viewer"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] text-[#ecfdf5] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 bg-black/70 flex items-center justify-center overflow-hidden p-3 sm:p-5 min-h-[260px]">
          <img
            src={photo.fullSrc}
            alt={`${commonName} (${scientificName}) — ${photo.title}`}
            referrerPolicy="no-referrer"
            className="max-h-[58vh] w-auto max-w-full object-contain rounded-xl border border-[#34d399]/18"
          />
        </div>

        <div className="px-5 py-4 bg-[#07120c]/92 border-t border-[#34d399]/16 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`font-mono text-[11px] font-semibold ${
                photo.reviewStatus === "PHOTO_APPROVED"
                  ? "text-[#34d399]"
                  : "text-[#f59e0b]"
              }`}
            >
              {photo.reviewStatus} · {photo.originalSource}
            </span>
            <span className="font-mono text-[11px] text-[#34d399]">
              Licence: {photo.imageLicence} · Retrieved: {photo.dateRetrieved.slice(0, 10)}
            </span>
          </div>
          <p className="text-[#ecfdf5]/85 leading-relaxed">
            <span className="font-semibold text-[#ecfdf5]">Photographer / Observer:</span>{" "}
            {photo.photographerObserver} ·{" "}
            <span className="font-semibold text-[#ecfdf5]">Attribution:</span>{" "}
            {photo.attribution}
          </p>
          {photo.sourceUrl && (
            <a
              href={photo.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#34d399] underline decoration-[#34d399]/40 hover:text-[#ecfdf5] break-all"
            >
              <span>Open original source &amp; licence record ({photo.sourceUrl})</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function DemoModeBanner({
  demoMode,
  onDisableDemo,
}: {
  demoMode: boolean;
  onDisableDemo: () => void;
}) {
  if (!demoMode) return null;

  return (
    <div
      className="mb-6 rounded-2xl border border-[#f59e0b]/40 bg-[#f59e0b]/12 backdrop-blur-md px-4 py-3.5 text-sm text-[#ecfdf5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      role="region"
      aria-label="Demo mode notice"
    >
      <div>
        <p className="font-display font-semibold text-[#fbbf24]">
          Demo Mode Active — Fictional Sample Observations Loaded
        </p>
        <p className="text-xs text-[#ecfdf5]/80 mt-0.5 leading-relaxed">
          Sample entries marked [DEMO SAMPLE] are for testing navigation and matching workflows only. They are not verified zoological, linguistic, or hospital data.
        </p>
      </div>
      <button
        type="button"
        onClick={onDisableDemo}
        className="shrink-0 whitespace-nowrap min-h-[40px] px-3.5 py-2 rounded-xl border border-[#f59e0b]/45 bg-[#07120c]/80 text-xs font-semibold text-[#fbbf24] hover:bg-[#f59e0b]/20 transition-colors cursor-pointer"
      >
        Exit Demo Mode
      </button>
    </div>
  );
}
