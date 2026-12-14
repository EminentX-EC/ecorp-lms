"use client";

import { useEffect, useRef } from "react";
import styles from "./login-stars.module.css";

// ENDGAME v44 uses 66 on desktop / 30 on mobile.
const DESKTOP_STARS = 99;
const MOBILE_STARS = 45;
const FRAME_MS = 1000 / 30;
const PIXEL_BUDGET = 1_600_000;

export function LoginStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 767px)");
    const story = canvas.parentElement?.querySelector(".login-story");
    const particles = Array.from({ length: DESKTOP_STARS }, (_, i) => ({
      x: Math.random(),
      phase: Math.random(),
      period: 24_000 + Math.random() * 16_000,
      drift: (Math.random() - 0.5) * 46,
      size: 0.9 + Math.random() * 1.05,
      glow: 0.38 + Math.random() * 0.34,
      spark: i % 11 === 0,
    }));

    let width = 0;
    let height = 0;
    let storyBox: DOMRect | undefined;
    let frame = 0;
    let layoutDirty = true;
    let paintedAt = 0;
    let tickAt = 0;
    let slowFrames = 0;
    let tooSlow = false;

    function draw(now: number) {
      if (!canvas || !ctx) return;
      if (layoutDirty) {
        const bounds = canvas.getBoundingClientRect();
        width = bounds.width;
        height = bounds.height;
        if (!width || !height) return;
        const scale = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(PIXEL_BUDGET / (width * height)));
        const w = Math.max(1, Math.floor(width * scale));
        const h = Math.max(1, Math.floor(height * scale));
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
        storyBox = story?.getBoundingClientRect();
        layoutDirty = false;
      }

      ctx.clearRect(0, 0, width, height);
      const count = mobile.matches ? MOBILE_STARS : DESKTOP_STARS;
      for (let i = 0; i < count; i += 1) {
        const star = particles[i];
        const progress = (star.phase + now / star.period) % 1;
        const y = height + 10 - progress * (height + 20);
        const x = (star.x * width + star.drift * (progress - 0.5) + width) % width;
        const fade = Math.min(1, progress * 9, (1 - progress) * 9);
        const onBlue = storyBox && x >= storyBox.left && x <= storyBox.right &&
          y >= storyBox.top && y <= storyBox.bottom;
        ctx.fillStyle = onBlue ? "#ffda83" : "#b17608";
        ctx.globalAlpha = star.glow * fade * (onBlue ? 1 : 0.34);
        const r = star.size;
        if (star.spark) {
          const tip = r * 2;
          ctx.beginPath();
          ctx.moveTo(x, y - tip);
          ctx.lineTo(x + r / 2, y - r / 2);
          ctx.lineTo(x + tip, y);
          ctx.lineTo(x + r / 2, y + r / 2);
          ctx.lineTo(x, y + tip);
          ctx.lineTo(x - r / 2, y + r / 2);
          ctx.lineTo(x - tip, y);
          ctx.lineTo(x - r / 2, y - r / 2);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      tickAt = 0;
      paintedAt = 0;
      slowFrames = 0;
    }

    function tick(now: number) {
      frame = 0;
      if (document.hidden || reduced.matches) return;
      if (tickAt && now - tickAt > 45) slowFrames += 1;
      else slowFrames = Math.max(0, slowFrames - 1);
      tickAt = now;
      // If the browser can't keep a comfortable cadence, remove the decoration.
      if (slowFrames >= 18) {
        tooSlow = true;
        sync();
        return;
      }
      if (!paintedAt || now - paintedAt >= FRAME_MS - 1) {
        paintedAt = now;
        draw(now);
      }
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      if (!canvas || !ctx) return;
      const shouldRun = !document.hidden && !reduced.matches && !tooSlow;
      canvas.style.visibility = shouldRun ? "visible" : "hidden";
      if (shouldRun && !frame) {
        layoutDirty = true;
        frame = requestAnimationFrame(tick);
      } else if (!shouldRun) {
        stop();
      }
    }

    const invalidate = () => { layoutDirty = true; };
    window.addEventListener("resize", invalidate, { passive: true });
    // The blue panel scrolls underneath the viewport-fixed overlay on phones.
    window.addEventListener("scroll", invalidate, { passive: true });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    sync();

    return () => {
      stop();
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("scroll", invalidate);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.stars} aria-hidden="true" />;
}
