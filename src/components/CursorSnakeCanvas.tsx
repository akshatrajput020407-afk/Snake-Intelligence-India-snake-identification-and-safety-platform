import React, { useEffect, useRef } from "react";

interface CursorSnakeCanvasProps {
  enabled: boolean;
}

const SEGMENT_COUNT = 24;
const IDLE_FADE_MS = 1500;
const OBSTACLE_SELECTORS = [
  "header",
  "nav",
  "footer",
  "main .glass-panel",
  "main .glass-panel-elevated",
  "main .glass-panel-sos",
  "main .surface-hero-banner",
  "main .surface-triage-amber",
  "main .surface-venom-card",
  "main .forest-glass-card",
  "main form",
  "main article",
  "[role='dialog']",
].join(",");

interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function collectObstacleRects(width: number, height: number): RectBox[] {
  const boxes: RectBox[] = [];
  const pad = 6;
  const elements = document.querySelectorAll(OBSTACLE_SELECTORS);
  for (const el of elements) {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (r.bottom < 0 || r.top > height || r.right < 0 || r.left > width) continue;
    boxes.push({
      left: r.left - pad,
      top: r.top - pad,
      right: r.right + pad,
      bottom: r.bottom + pad,
    });
  }
  return boxes;
}

function pointInsideAnyBox(x: number, y: number, boxes: RectBox[]): boolean {
  for (const b of boxes) {
    if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) {
      return true;
    }
  }
  return false;
}

/**
 * Optional desktop-only articulated emerald snake that gently glides in outer ambient forest margins.
 * Strictly sits behind main UI layers (z-[1]), clips out all cards/forms/buttons/headers/results,
 * and disables automatically on touch devices or under prefers-reduced-motion.
 */
export function CursorSnakeCanvas({ enabled }: CursorSnakeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer || motionQuery.matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let obstacleRects: RectBox[] = [];
    let lastRectRefreshAt = 0;

    const refreshRects = (force = false) => {
      const now = performance.now();
      if (!force && now - lastRectRefreshAt < 220) return;
      lastRectRefreshAt = now;
      obstacleRects = collectObstacleRects(width, height);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      refreshRects(true);
    };
    resize();

    const segments = Array.from({ length: SEGMENT_COUNT }, () => ({
      x: -200,
      y: -200,
    }));

    let targetX = -200;
    let targetY = -200;
    let initialized = false;
    let lastMoveAt = 0;
    let opacity = 0;
    let rafId = 0;
    let running = false;
    let isDisposed = false;

    const drawFrame = () => {
      if (isDisposed || document.hidden || motionQuery.matches) {
        ctx.clearRect(0, 0, width, height);
        running = false;
        return;
      }

      refreshRects(false);

      const now = performance.now();
      const idleMs = now - lastMoveAt;
      const pointerOverContent = pointInsideAnyBox(targetX, targetY, obstacleRects);
      const targetOpacity =
        idleMs > IDLE_FADE_MS || pointerOverContent ? 0 : 0.72;
      opacity += (targetOpacity - opacity) * 0.14;

      ctx.clearRect(0, 0, width, height);

      if (opacity < 0.015 && targetOpacity === 0) {
        running = false;
        return;
      }

      segments[0].x += (targetX - segments[0].x) * 0.24;
      segments[0].y += (targetY - segments[0].y) * 0.24;

      for (let i = 1; i < SEGMENT_COUNT; i++) {
        const prev = segments[i - 1];
        const curr = segments[i];
        const dx = prev.x - curr.x;
        const dy = prev.y - curr.y;
        const dist = Math.hypot(dx, dy);
        const spacing = 5.4;
        if (dist > spacing) {
          const angle = Math.atan2(dy, dx);
          curr.x = prev.x - Math.cos(angle) * spacing;
          curr.y = prev.y - Math.sin(angle) * spacing;
        }
      }

      ctx.save();
      // Even-odd inverse clip excludes all cards, forms, text panels, photos, headers, and SOS banners
      if (obstacleRects.length > 0) {
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        for (const box of obstacleRects) {
          ctx.rect(box.left, box.top, box.right - box.left, box.bottom - box.top);
        }
        ctx.clip("evenodd");
      }
      ctx.globalAlpha = opacity;

      for (let i = SEGMENT_COUNT - 1; i >= 1; i--) {
        const curr = segments[i];
        const prev = segments[i - 1];
        const t = 1 - i / SEGMENT_COUNT;
        const r = 1.1 + t * 3.4;

        ctx.strokeStyle = i % 3 === 0 ? "#047857" : "#10b981";
        ctx.lineWidth = r * 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(curr.x, curr.y);
        ctx.lineTo(prev.x, prev.y);
        ctx.stroke();

        if (i % 4 === 0 && t > 0.25) {
          ctx.fillStyle = "rgba(52, 211, 153, 0.7)";
          ctx.beginPath();
          ctx.arc(curr.x, curr.y, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const head = segments[0];
      const neck = segments[1];
      const headAngle = Math.atan2(head.y - neck.y, head.x - neck.x);
      ctx.translate(head.x, head.y);
      ctx.rotate(headAngle);

      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.ellipse(2, 0, 5.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(3, -1.6, 1.1, 0, Math.PI * 2);
      ctx.arc(3, 1.6, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const startLoop = () => {
      if (!running && !document.hidden && !motionQuery.matches) {
        running = true;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      lastMoveAt = performance.now();

      if (!initialized) {
        initialized = true;
        for (const seg of segments) {
          seg.x = targetX;
          seg.y = targetY;
        }
      }
      startLoop();
    };

    const handleScroll = () => {
      refreshRects(true);
    };

    const handleVisibility = () => {
      if (document.hidden && running) {
        window.cancelAnimationFrame(rafId);
        running = false;
      }
    };

    const handleMotionChange = () => {
      if (motionQuery.matches) {
        window.cancelAnimationFrame(rafId);
        running = false;
        ctx.clearRect(0, 0, width, height);
      }
    };

    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibility);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery.removeEventListener("change", handleMotionChange);
      ctx.clearRect(0, 0, width, height);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      id="cursor-snake"
      ref={canvasRef}
      aria-hidden="true"
      className="hidden lg:block fixed inset-0 pointer-events-none z-[1]"
    />
  );
}
