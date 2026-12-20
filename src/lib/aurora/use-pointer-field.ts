"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Frame-rate-independent smooth pointer tracker & boundary balloon-pop physics:
 *  - Inside Hero: smoothly glides 1:1 with the arrow using dt-normalized easing.
 *  - Exiting Hero (top navbar, bottom Hero edge, left/right edges, or scroll):
 *    intersects the exit ray with the exact Hero boundary, glides smoothly until
 *    touching that border, and triggers a time-eased balloon-pop + shockwave
 *    ripple directly on the border.
 */

export interface PointerFieldOptions {
  /** Legacy ease option retained for signature compatibility. */
  ease?: number;
  /** Whether pointer tracking is enabled. */
  enabled: boolean;
  /** Called per frame with normalized pointer [-1, 1], lens active, pulse, and pop burst [0, 1]. */
  onChange: (x: number, y: number, active: number, pulse: number, burst: number) => void;
}

const POP_DURATION_MS = 440;
const PULSE_DURATION_MS = 640;

export function usePointerField({ ease = 0.45, enabled, onChange }: PointerFieldOptions) {
  const hostRef = useRef<HTMLElement | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !enabled) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const box = { left: 0, top: 0, right: 0, bottom: 0, width: 1, height: 1 };
    const measure = () => {
      const r = host.getBoundingClientRect();
      box.left = r.left;
      box.top = r.top;
      box.right = r.right;
      box.bottom = r.bottom;
      box.width = r.width || 1;
      box.height = r.height || 1;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);

    const toNorm = (cx: number, cy: number): [number, number] => [
      Math.max(-1, Math.min(1, ((cx - box.left) / box.width - 0.5) * 2)),
      Math.max(-1, Math.min(1, ((cy - box.top) / box.height - 0.5) * 2)),
    ];

    /** Intersects segment (x0,y0)->(x1,y1) with the Hero boundary rect. */
    const intersectBorder = (x0: number, y0: number, x1: number, y1: number): [number, number] => {
      const minX = box.left + 10;
      const maxX = Math.max(minX + 1, box.right - 10);
      const minY = Math.max(box.top + 10, 68);
      const maxY = Math.max(minY + 1, box.bottom - 18);

      const dx = x1 - x0;
      const dy = y1 - y0;
      let tBest = 1;

      if (dx < -0.001 && x1 < minX) tBest = Math.min(tBest, (minX - x0) / dx);
      if (dx > 0.001 && x1 > maxX) tBest = Math.min(tBest, (maxX - x0) / dx);
      if (dy < -0.001 && y1 < minY) tBest = Math.min(tBest, (minY - y0) / dy);
      if (dy > 0.001 && y1 > maxY) tBest = Math.min(tBest, (maxY - y0) / dy);

      tBest = Math.max(0, Math.min(1, tBest));
      const ix = Math.max(minX, Math.min(maxX, x0 + dx * tBest));
      const iy = Math.max(minY, Math.min(maxY, y0 + dy * tBest));
      return [ix, iy];
    };

    let hasPointer = false;
    let lastInsideClientX = 0;
    let lastInsideClientY = 0;
    let lastClientX = 0;
    let lastClientY = 0;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    let mode: "idle" | "inside" | "glidingToBorder" = "idle";
    let currentActive = 0;
    let pulseStartMs = -1;
    let burstStartMs = -1;

    let raf = 0;
    let running = false;
    let prevNow = 0;

    const evaluate = (clientX: number, clientY: number, isScroll = false) => {
      const minX = box.left + 10;
      const maxX = Math.max(minX + 1, box.right - 10);
      const minY = Math.max(box.top + 10, 68);
      const maxY = Math.max(minY + 1, box.bottom - 18);
      const inHero =
        finePointer &&
        clientX >= minX &&
        clientX <= maxX &&
        clientY >= minY &&
        clientY <= maxY;

      if (inHero) {
        lastInsideClientX = clientX;
        lastInsideClientY = clientY;
        const [nx, ny] = toNorm(clientX, clientY);
        targetX = nx;
        targetY = ny;

        if (mode === "idle" && currentActive < 0.02) {
          currentX = nx;
          currentY = ny;
        }
        mode = "inside";
        burstStartMs = -1;
      } else if (mode === "inside") {
        // Compute exact border touch point in direction of movement (or clamp on scroll)
        const [bx, by] = isScroll
          ? [
              Math.max(minX, Math.min(maxX, clientX)),
              Math.max(minY, Math.min(maxY, clientY)),
            ]
          : intersectBorder(lastInsideClientX, lastInsideClientY, clientX, clientY);

        const [nx, ny] = toNorm(bx, by);
        targetX = nx;
        targetY = ny;
        mode = "glidingToBorder";
      }
    };

    const tick = (now: number) => {
      const dt = prevNow > 0 ? Math.min((now - prevNow) / 1000, 0.05) : 1 / 60;
      prevNow = now;

      // Frame-rate-independent silky exponential smoothing
      const speedScale = Math.max(0.25, ease / 0.45);
      const posFactor = 1 - Math.exp(-(mode === "glidingToBorder" ? 32 : 26) * speedScale * dt);
      currentX += (targetX - currentX) * posFactor;
      currentY += (targetY - currentY) * posFactor;

      if (mode === "inside") {
        const appearFactor = 1 - Math.exp(-16 * dt);
        currentActive += (1 - currentActive) * appearFactor;
        if (currentActive > 0.997) currentActive = 1;
      } else if (mode === "glidingToBorder") {
        // Stay visible as the sphere finishes gliding onto the Hero border, then POP!
        const distToEdge = Math.hypot(targetX - currentX, targetY - currentY);
        if (distToEdge < 0.025) {
          currentX = targetX;
          currentY = targetY;
          mode = "idle";
          currentActive = 0;
          burstStartMs = now;
          pulseStartMs = now;
        }
      } else {
        const fadeFactor = 1 - Math.exp(-18 * dt);
        currentActive *= 1 - fadeFactor;
        if (currentActive < 0.003) currentActive = 0;
      }

      // Linear 1 -> 0 time countdowns so GLSL applies exact smooth easing curves
      let burstVal = 0;
      if (burstStartMs >= 0) {
        const p = (now - burstStartMs) / POP_DURATION_MS;
        if (p >= 1) burstStartMs = -1;
        else burstVal = 1 - p;
      }

      let pulseVal = 0;
      if (pulseStartMs >= 0) {
        const p = (now - pulseStartMs) / PULSE_DURATION_MS;
        if (p >= 1) pulseStartMs = -1;
        else pulseVal = 1 - p;
      }

      onChangeRef.current(currentX, currentY, currentActive, pulseVal, burstVal);

      const posMoving =
        mode !== "idle" &&
        (Math.abs(targetX - currentX) > 0.0005 || Math.abs(targetY - currentY) > 0.0005);

      const keepRunning =
        mode === "glidingToBorder" ||
        posMoving ||
        (mode === "inside" && currentActive < 0.999) ||
        (mode === "idle" && currentActive > 0.003) ||
        burstStartMs >= 0 ||
        pulseStartMs >= 0;

      if (keepRunning) {
        raf = requestAnimationFrame(tick);
      } else {
        prevNow = 0;
        running = false;
      }
    };

    const start = () => {
      if (running) return;
      running = true;
      prevNow = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hasPointer = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      evaluate(lastClientX, lastClientY, false);
      start();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hasPointer = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      measure();
      evaluate(lastClientX, lastClientY, false);
      if (mode === "inside") {
        pulseStartMs = performance.now();
      }
      start();
    };

    const onLeave = (e: MouseEvent) => {
      if (mode === "inside") {
        measure();
        const cx = typeof e.clientX === "number" ? e.clientX : lastClientX;
        const cy = typeof e.clientY === "number" ? e.clientY : lastClientY;
        evaluate(cx, cy, false);
        start();
      }
      hasPointer = false;
    };

    const onBlur = () => {
      if (mode === "inside") {
        measure();
        evaluate(lastClientX, lastClientY, true);
        start();
      }
      hasPointer = false;
    };

    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        measure();
        if (hasPointer) {
          evaluate(lastClientX, lastClientY, true);
          start();
        }
      });
    };

    const onResize = () => {
      measure();
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        mode = "idle";
        currentActive = 0;
        burstStartMs = -1;
        pulseStartMs = -1;
        onChangeRef.current(currentX, currentY, 0, 0, 0);
        return;
      }
      if (hasPointer) {
        evaluate(lastClientX, lastClientY, true);
        start();
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onBlur);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
    };
  }, [enabled, ease]);

  const setHost = useCallback((node: HTMLElement | null) => {
    hostRef.current = node;
  }, []);

  return { setHost };
}
