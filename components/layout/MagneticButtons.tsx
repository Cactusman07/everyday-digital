"use client";

// Magnetic buttons: while the mouse is over a button it leans towards the
// pointer, and when the mouse leaves it springs back. One set of listeners
// on the document covers every button on every page, including ones added
// later, so nothing needs wrapping: anything matching MAGNETIC gets it.
//
// Mouse only (touch and pens are left alone), and off for reduced motion.
// It moves the element with the `translate` property, which adds to any
// `transform` the button's own hover style uses rather than replacing it.

import { useEffect } from "react";
import { REDUCED_MOTION } from "@/lib/scroll";

/** What pulls: buttons, the hero calls to action, and anything opted in. */
export const MAGNETIC = ".btn, .cta, [data-magnetic]";
/** Share of the pointer's distance from centre that the button follows. */
const PULL = 0.3;
/** Furthest a button moves, as a share of its height, and in px. */
const MAX_SHARE = 0.4;
const MAX_PX = 12;
/** Spring: how hard it pulls towards the target, and how much speed it keeps. */
const STIFFNESS = 0.16;
const DAMPING = 0.72;

interface Spring {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
}

export default function MagneticButtons() {
  useEffect(() => {
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia(REDUCED_MOTION);
    const springs = new Map<HTMLElement, Spring>();
    let active: HTMLElement | null = null;
    let frame = 0;

    const tick = () => {
      frame = 0;
      let moving = false;
      for (const [el, s] of springs) {
        s.vx = (s.vx + (s.tx - s.x) * STIFFNESS) * DAMPING;
        s.vy = (s.vy + (s.ty - s.y) * STIFFNESS) * DAMPING;
        s.x += s.vx;
        s.y += s.vy;
        const settled =
          Math.abs(s.x - s.tx) + Math.abs(s.y - s.ty) < 0.05 &&
          Math.abs(s.vx) + Math.abs(s.vy) < 0.05;
        if (settled && !s.tx && !s.ty) {
          // Back home: hand the button its own styles again
          el.style.translate = "";
          springs.delete(el);
          continue;
        }
        el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
        if (!settled) moving = true;
      }
      // Sleep while every button is still; the next mouse move wakes it
      if (moving) frame = requestAnimationFrame(tick);
    };
    const run = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const release = (el: HTMLElement | null) => {
      const s = el && springs.get(el);
      if (s) {
        s.tx = 0;
        s.ty = 0;
        run();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !mouse.matches || reduce.matches) return;
      const el =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>(MAGNETIC)
          : null;
      if (el !== active) {
        release(active);
        active = el;
      }
      if (!el) return;
      let s = springs.get(el);
      if (!s) {
        s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
        springs.set(el, s);
      }
      // The box includes the current lean, so take it off to find the
      // button's resting centre.
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2 - s.x;
      const cy = r.top + r.height / 2 - s.y;
      const max = Math.min(MAX_PX, r.height * MAX_SHARE);
      const clampTo = (v: number) => Math.max(-max, Math.min(max, v));
      s.tx = clampTo((e.clientX - cx) * PULL);
      s.ty = clampTo((e.clientY - cy) * PULL);
      run();
    };

    const releaseActive = () => {
      release(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", releaseActive);
    window.addEventListener("blur", releaseActive);
    // Scrolling moves the page under a still mouse: let go until it moves again
    window.addEventListener("scroll", releaseActive, { passive: true });

    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener(
        "pointerleave",
        releaseActive,
      );
      window.removeEventListener("blur", releaseActive);
      window.removeEventListener("scroll", releaseActive);
      cancelAnimationFrame(frame);
      for (const el of springs.keys()) el.style.translate = "";
    };
  }, []);

  return null;
}
