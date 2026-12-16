import React, { useEffect, useMemo, useRef, useState } from "react";
import { EyeOff, Sparkles } from "lucide-react";
import { SnakeLogo } from "./BrandVisuals";

interface SnakeLoadingTrackerProps {
  visible: boolean;
  onComplete: () => void;
  starterCount: number;
  fieldGuideCount: number;
  checklistCount: number;
  isReplay?: boolean;
}

interface SnakeFactItem {
  title: string;
  text: string;
}

const EDUCATIONAL_SNAKE_FACTS: SnakeFactItem[] = [
  {
    title: "Ecological Guardians",
    text: "Over 300 snake species inhabit India, and the vast majority are non-venomous and vital for natural rodent control across farms and forests.",
  },
  {
    title: "Jacobson's Organ",
    text: "Snakes sample scent molecules in the air using a forked tongue, transferring chemical cues directly to the roof-of-mouth vomeronasal organ.",
  },
  {
    title: "Dusk & Night Safety",
    text: "Most accidental snakebites occur after sunset — carrying a bright torch and wearing closed footwear along grassy paths dramatically lowers risk.",
  },
  {
    title: "Antivenom & Hospital Care",
    text: "India's polyvalent antivenom targets the medically significant 'Big Four', while regional venomous species always require prompt hospital clinical assessment.",
  },
  {
    title: "Ground Vibration Sense",
    text: "Snakes have no external ears; instead, their jawbones and inner ear structures detect subtle ground vibrations from approaching footsteps.",
  },
  {
    title: "Safe-Distance Coexistence",
    text: "Keeping a calm distance of at least 2–3 metres gives wild snakes space to retreat peacefully without defensive conflict.",
  },
];

/**
 * Shared sinusoidal Canvas snake renderer used by both the full-screen loading tracker
 * and the inline asynchronous operation tracker (e.g., experimental photo scanning).
 */
function drawSinusoidalSnakeFrame(
  ctx: CanvasRenderingContext2D,
  cssW: number,
  cssH: number,
  timeSec: number,
  progress: number,
  reducedMotion: boolean,
  indeterminate: boolean
) {
  ctx.clearRect(0, 0, cssW, cssH);

  const pad = Math.max(24, Math.min(34, cssW * 0.065));
  const trackWidth = cssW - pad * 2;
  const midY = cssH / 2;
  const amp = Math.min(18, cssH * 0.17);
  const cycles = cssW >= 460 ? 3.15 : 2.55;
  const freq = (Math.PI * cycles) / trackWidth;
  const phase = reducedMotion ? 0 : timeSec * 4.1;

  const getTrackY = (x: number, p: number) =>
    midY + Math.sin((x - pad) * freq - p) * amp;

  // 1. Subtle dotted sinusoidal path across the full width
  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([2.5, 8.5]);
  ctx.strokeStyle = "rgba(52, 211, 153, 0.24)";
  ctx.lineWidth = 1.6;
  for (let x = pad; x <= cssW - pad; x += 4) {
    const y = getTrackY(x, phase * 0.22);
    if (x === pad) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // 2. Pulsing amber goal marker at the right end of the path
  const endX = cssW - pad;
  const endY = getTrackY(endX, phase * 0.22);
  const pulse = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(timeSec * 5.2);

  const targetGlow = ctx.createRadialGradient(endX, endY, 1, endX, endY, 16);
  targetGlow.addColorStop(0, `rgba(245, 158, 11, ${0.44 * pulse})`);
  targetGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = targetGlow;
  ctx.beginPath();
  ctx.arc(endX, endY, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(245, 158, 11, ${0.38 + 0.48 * pulse})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(
    endX,
    endY,
    8.5 + (reducedMotion ? 0 : 1.5 * Math.sin(timeSec * 5.2)),
    0,
    Math.PI * 2
  );
  ctx.stroke();

  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(endX, endY, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // 3. Compute snake head & tail coordinates
  // For indeterminate async operations (e.g., API requests), glide smoothly across the path
  // without ever falsely claiming 100% completion before the request resolves.
  const clampedProgress = indeterminate
    ? reducedMotion
      ? 0.56
      : 0.14 + 0.76 * (0.5 - 0.5 * Math.cos(timeSec * 1.45))
    : Math.max(0.03, Math.min(1, progress));

  const headX = pad + clampedProgress * trackWidth;
  const maxBodyLen = Math.min(trackWidth * 0.48, 215);
  const tailLen = indeterminate
    ? Math.min(headX - pad + 18, maxBodyLen * 0.72)
    : Math.min(headX - pad, maxBodyLen);
  const tailStartX = Math.max(pad, headX - tailLen);
  const segments = 56;

  const pts: Array<{ x: number; y: number; frac: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const frac = i / segments; // 0 = tail, 1 = head
    const x = tailStartX + frac * (headX - tailStartX);
    const y = getTrackY(x, phase);
    pts.push({ x, y, frac });
  }

  // Soft emerald aura under snake body
  ctx.save();
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.strokeStyle = "rgba(16, 185, 129, 0.24)";
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();

  // Tapered banded emerald/forest body + dorsal amber spots + mint ventral edge highlight
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const radius = 1.6 + Math.pow(curr.frac, 0.72) * 5.8;
    const isLightBand = i % 4 < 2;

    ctx.strokeStyle = isLightBand ? "#10b981" : "#047857";
    ctx.lineWidth = radius * 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(curr.x, curr.y);
    ctx.stroke();

    if (i % 2 === 0 && curr.frac > 0.22) {
      ctx.fillStyle = "rgba(236, 253, 245, 0.28)";
      ctx.beginPath();
      ctx.arc(
        curr.x,
        curr.y + radius * 0.42,
        Math.max(0.8, radius * 0.26),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    if (i % 5 === 0 && curr.frac > 0.2 && curr.frac < 0.94) {
      ctx.fillStyle = "rgba(245, 158, 11, 0.8)";
      ctx.beginPath();
      ctx.arc(
        curr.x,
        curr.y - radius * 0.16,
        Math.max(1.1, radius * 0.3),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // 4. Rotating snake head with flicking forked tongue & slit-pupil amber eyes
  const headPt = pts[pts.length - 1];
  const neckPt = pts[Math.max(0, pts.length - 3)];
  const angle = Math.atan2(headPt.y - neckPt.y, headPt.x - neckPt.x);

  ctx.save();
  ctx.translate(headPt.x, headPt.y);
  ctx.rotate(angle);

  // Flicking forked tongue
  const tongueCycle = reducedMotion ? 0.5 : (timeSec * 2.4) % 1;
  if (tongueCycle < 0.42) {
    const ext = Math.sin((tongueCycle / 0.42) * Math.PI) * 11;
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(9 + ext, 0);
    ctx.moveTo(9 + ext, 0);
    ctx.lineTo(9 + ext + 3.4, -2.8);
    ctx.moveTo(9 + ext, 0);
    ctx.lineTo(9 + ext + 3.4, 2.8);
    ctx.stroke();
  }

  // Sculpted emerald head
  const headGrad = ctx.createLinearGradient(-5, -7, 11, 7);
  headGrad.addColorStop(0, "#047857");
  headGrad.addColorStop(0.55, "#10b981");
  headGrad.addColorStop(1, "#34d399");

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(11.5, 0);
  ctx.quadraticCurveTo(6, -7.4, -3.5, -5.9);
  ctx.quadraticCurveTo(-6.5, 0, -3.5, 5.9);
  ctx.quadraticCurveTo(6, 7.4, 11.5, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle dorsal head highlight
  ctx.strokeStyle = "rgba(236, 253, 245, 0.34)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.lineTo(5.8, 0);
  ctx.stroke();

  // Glowing amber eyes with dark vertical slit pupils
  for (const eyeY of [-3.3, 3.3]) {
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(3.3, eyeY, 2.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#040a07";
    ctx.fillRect(2.95, eyeY - 1.45, 0.85, 2.9);
  }

  // Nostrils
  ctx.fillStyle = "#040a07";
  ctx.beginPath();
  ctx.arc(8.4, -1.4, 0.65, 0, Math.PI * 2);
  ctx.arc(8.4, 1.4, 0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function SnakeLoadingTracker({
  visible,
  onComplete,
  starterCount,
  fieldGuideCount,
  checklistCount,
  isReplay = false,
}: SnakeLoadingTrackerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef<number>(0);
  const completedRef = useRef<boolean>(false);

  const [displayPercent, setDisplayPercent] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [factIndex, setFactIndex] = useState(() =>
    Math.floor(Math.random() * EDUCATIONAL_SNAKE_FACTS.length)
  );
  const [factVisible, setFactVisible] = useState(true);

  const stages = useMemo(
    () => [
      {
        threshold: 0,
        message: `Loading starter taxonomic archive (${starterCount} species)...`,
      },
      {
        threshold: 28,
        message: `Hydrating Field Guide (${fieldGuideCount}) & Checklist (${checklistCount})...`,
      },
      {
        threshold: 58,
        message: "Preparing forest canopy atmosphere & typography...",
      },
      {
        threshold: 82,
        message: "Verifying species dossiers, scanner & SOS routes...",
      },
      {
        threshold: 99,
        message: "Snake Intelligence workspace ready.",
      },
    ],
    [starterCount, fieldGuideCount, checklistCount]
  );

  const currentMessage = useMemo(() => {
    let msg = stages[0].message;
    for (const s of stages) {
      if (displayPercent >= s.threshold) msg = s.message;
    }
    return msg;
  }, [displayPercent, stages]);

  // Skip dismisses ONLY the visual animation overlay — never cancels hydration or app state
  const dismissLoader = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      onComplete();
    }, 320);
  };

  // Rotating educational snake facts with gentle fade
  useEffect(() => {
    if (!visible) return;
    const interval = window.setInterval(() => {
      setFactVisible(false);
      window.setTimeout(() => {
        setFactIndex((prev) => (prev + 1) % EDUCATIONAL_SNAKE_FACTS.length);
        setFactVisible(true);
      }, 240);
    }, 2600);
    return () => window.clearInterval(interval);
  }, [visible]);

  // Real readiness tracking + sinusoidal snake animation
  useEffect(() => {
    if (!visible) return;

    completedRef.current = false;
    progressRef.current = 0;
    setDisplayPercent(0);
    setFadingOut(false);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion && !isReplay) {
      onComplete();
      return;
    }

    let fontsReady = false;
    let domReady =
      document.readyState === "complete" ||
      document.readyState === "interactive";

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        fontsReady = true;
      });
    } else {
      fontsReady = true;
    }

    const onDomReady = () => {
      domReady = true;
    };
    if (!domReady) {
      window.addEventListener("DOMContentLoaded", onDomReady, { once: true });
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const CSS_W = 520;
    const CSS_H = 108;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas && ctx) {
      canvas.width = CSS_W * dpr;
      canvas.height = CSS_H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    let rafId = 0;
    const startedAt = performance.now();
    const targetDurationMs = isReplay ? 3200 : 2300;

    const tick = (now: number) => {
      if (completedRef.current) return;
      if (document.hidden) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const elapsed = now - startedAt;
      const timeSec = elapsed / 1000;

      // Never claim 100% until DOM & fonts have genuinely finished loading
      let readinessCeiling = 0.42;
      if (domReady) readinessCeiling = 0.86;
      if (domReady && fontsReady) readinessCeiling = 1.0;

      const timeFraction = Math.min(1, elapsed / targetDurationMs);
      const targetProgress =
        readinessCeiling < 1
          ? Math.min(readinessCeiling, timeFraction * 0.94)
          : timeFraction;

      progressRef.current += (targetProgress - progressRef.current) * 0.14;
      if (readinessCeiling === 1 && elapsed >= targetDurationMs) {
        progressRef.current = Math.min(1, progressRef.current + 0.05);
      }

      const pct =
        readinessCeiling < 1
          ? Math.min(94, Math.round(progressRef.current * 100))
          : Math.min(100, Math.round(progressRef.current * 100));

      setDisplayPercent(pct);
      if (ctx) {
        drawSinusoidalSnakeFrame(
          ctx,
          CSS_W,
          CSS_H,
          timeSec,
          progressRef.current,
          reducedMotion,
          false
        );
      }

      if (progressRef.current >= 0.995 && readinessCeiling >= 1) {
        setDisplayPercent(100);
        if (ctx) {
          drawSinusoidalSnakeFrame(ctx, CSS_W, CSS_H, timeSec, 1, reducedMotion, false);
        }
        window.setTimeout(dismissLoader, 240);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("DOMContentLoaded", onDomReady);
    };
  }, [visible, isReplay]);

  if (!visible) return null;

  const activeFact = EDUCATIONAL_SNAKE_FACTS[factIndex];

  return (
    <div
      id="snake-loader"
      role="status"
      aria-live="polite"
      aria-label="Loading Snake Intelligence workspace"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-5 bg-[#040a07]/96 backdrop-blur-2xl hex-scale-bg transition-opacity duration-300 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Layered radial forest canopy lighting */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 68% 48% at 50% 40%, rgba(16, 185, 129, 0.16) 0%, rgba(7, 18, 12, 0.5) 56%, rgba(4, 10, 7, 0.94) 100%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center text-center">
        {/* Brand Header */}
        <div className="flex items-center gap-3.5 mb-2">
          <SnakeLogo className="w-12 h-12 shrink-0" tone="emerald" />
          <div className="text-left">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight snake-shimmer">
              Snake Intelligence
            </h1>
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#34d399]/80">
              India Wildlife &amp; Herpetology Field Guide
            </p>
          </div>
        </div>

        {/* Animated Sinusoidal Snake Progress Track */}
        <div className="w-full mt-5 mb-2 flex flex-col items-center">
          <canvas
            ref={canvasRef}
            className="w-full max-w-[520px] h-[108px]"
            aria-hidden="true"
          />

          {/* Live Status Message & Honest Readiness Indicator */}
          <div className="w-full max-w-[500px] flex items-center justify-between gap-3 px-2 mt-1">
            <p
              className="text-xs text-[#ecfdf5]/82 text-left truncate"
              title={currentMessage}
            >
              {currentMessage}
            </p>
            <span className="font-mono text-sm font-bold text-[#34d399] tabular-nums shrink-0">
              {displayPercent}%
            </span>
          </div>
        </div>

        {/* Rotating Educational Fact of the Day */}
        <div className="w-full max-w-[500px] mt-5 rounded-2xl border border-[#34d399]/20 bg-[#0b1a12]/82 px-5 py-4 text-left shadow-xl">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <Sparkles
                className="w-3.5 h-3.5 text-[#f59e0b]"
                aria-hidden="true"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#fbbf24]">
                Snake Field Fact
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#34d399]/70 tabular-nums">
              {factIndex + 1} / {EDUCATIONAL_SNAKE_FACTS.length}
            </span>
          </div>
          <div
            className={`min-h-[60px] transition-opacity duration-250 ${
              factVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <p className="font-display text-sm font-bold text-[#ecfdf5]">
              {activeFact.title}
            </p>
            <p className="text-xs sm:text-sm text-[#ecfdf5]/82 leading-relaxed mt-0.5">
              {activeFact.text}
            </p>
          </div>
        </div>

        {/* Non-Blocking Skip Animation Action */}
        <div className="mt-5 flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={dismissLoader}
            className="min-h-[44px] px-5 py-2 rounded-xl border border-[#34d399]/35 bg-[#10261b]/80 hover:bg-[#10b981]/20 text-xs font-mono font-semibold text-[#ecfdf5] transition-colors cursor-pointer"
          >
            Skip animation →
          </button>
          <span className="font-mono text-[10px] text-[#ecfdf5]/48">
            Dismisses the visual animation only; workspace loading continues uninterrupted.
          </span>
        </div>
      </div>
    </div>
  );
}

interface InlineSnakeProgressTrackProps {
  active: boolean;
  statusMessage: string;
  subtitle?: string;
}

/**
 * Reusable inline sinusoidal snake tracker for real asynchronous tasks
 * (such as Experimental Visual Feature Analysis in the Sighting Scanner).
 * - Never displays fake completion percentages or claims completion early.
 * - Includes a Skip Animation button that hides the visual animation WITHOUT cancelling the live request.
 */
export function InlineSnakeProgressTrack({
  active,
  statusMessage,
  subtitle = "Live request in progress — no simulated progress percentages or premature completion.",
}: InlineSnakeProgressTrackProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visualSkipped, setVisualSkipped] = useState(false);
  const [factIndex, setFactIndex] = useState(0);

  // Reset skip state whenever a brand-new async operation begins
  useEffect(() => {
    if (active) {
      setVisualSkipped(false);
    }
  }, [active]);

  useEffect(() => {
    if (!active || visualSkipped) return;
    const timer = window.setInterval(() => {
      setFactIndex((prev) => (prev + 1) % EDUCATIONAL_SNAKE_FACTS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [active, visualSkipped]);

  useEffect(() => {
    if (!active || visualSkipped) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const CSS_W = 460;
    const CSS_H = 74;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CSS_W * dpr;
    canvas.height = CSS_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const timeSec = (now - startedAt) / 1000;
      drawSinusoidalSnakeFrame(ctx, CSS_W, CSS_H, timeSec, 0.5, reducedMotion, true);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, visualSkipped]);

  if (!active) return null;

  if (visualSkipped) {
    return (
      <div
        className="rounded-xl border border-[#34d399]/24 bg-[#07120c]/88 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
        role="status"
        aria-live="polite"
      >
        <div className="space-y-0.5">
          <p className="font-mono text-[11px] font-semibold text-[#34d399]">
            {statusMessage}
          </p>
          <p className="text-[11px] text-[#ecfdf5]/65">
            Visual animation hidden — request is still running in the background.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVisualSkipped(false)}
          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#34d399]/28 bg-[#0b1a12] hover:bg-[#10261b] font-mono text-[10px] text-[#34d399] cursor-pointer"
        >
          Show Animation
        </button>
      </div>
    );
  }

  const fact = EDUCATIONAL_SNAKE_FACTS[factIndex];

  return (
    <div
      className="rounded-2xl border border-[#34d399]/28 bg-[#040a07]/88 hex-scale-subtle p-4 space-y-3 animate-panel-enter"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-mono text-[11px] font-semibold text-[#34d399]">
            {statusMessage}
          </p>
          <p className="text-[11px] text-[#ecfdf5]/65">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setVisualSkipped(true)}
          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#34d399]/25 bg-[#0b1a12] hover:bg-[#10261b] font-mono text-[10px] text-[#ecfdf5]/85 hover:text-[#34d399] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <EyeOff className="w-3 h-3" aria-hidden="true" />
          <span>Skip Animation</span>
        </button>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full max-w-[460px] h-[74px] mx-auto block"
        aria-hidden="true"
      />

      <div className="rounded-xl bg-[#0b1a12]/80 border border-[#34d399]/14 px-3.5 py-2.5 text-xs">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#fbbf24]">
          While waiting · {fact.title}
        </p>
        <p className="text-[#ecfdf5]/80 mt-0.5 leading-relaxed">{fact.text}</p>
      </div>
    </div>
  );
}
