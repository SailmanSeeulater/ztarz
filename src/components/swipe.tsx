"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { haptic, prefersReducedMotion } from "@/lib/haptics";

export type SwipeAction = { label: string; tone?: "good" | "bad"; run: () => void };

const COMMIT = 96; // px past which letting go commits
const SLOP = 12; // px of sideways travel before a touch counts as a swipe

/**
 * Touch only: drag the card sideways to answer. It tilts as it goes and a label shows what
 * letting go will do; short of the threshold it springs back. With no action on a side, the card
 * resists that way. Vertical scrolling, text selection and sideways-scrolling code are untouched.
 */
export function Swipe({
  left,
  right,
  resetKey,
  children,
}: {
  left?: SwipeAction;
  right?: SwipeAction;
  /** Changes when a new card arrives (or a commit failed), putting the card back in place. */
  resetKey: unknown;
  children: React.ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLDivElement>(null);
  const actions = useRef({ left, right });
  useEffect(() => {
    actions.current = { left, right };
  });

  // Back to rest before the next card paints.
  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    node.style.transition = "none";
    node.style.transform = "";
    node.style.opacity = "";
    if (badge.current) badge.current.style.opacity = "0";
  }, [resetKey]);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    let id: number | null = null;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let swiping = false;
    let armed: "left" | "right" | null = null;

    const paint = () => {
      const { left: l, right: r } = actions.current;
      const act = dx < 0 ? l : r;
      // No action that way: follow the finger at a fifth of the speed.
      const x = act ? dx : dx * 0.2;
      node.style.transform = `translateX(${x}px) rotate(${x / 28}deg)`;
      const b = badge.current;
      if (b) {
        const past = act && Math.abs(dx) >= COMMIT;
        b.textContent = act?.label ?? "";
        b.dataset.tone = act?.tone ?? "";
        b.dataset.side = dx < 0 ? "left" : "right";
        b.dataset.armed = past ? "true" : "false";
        b.style.opacity = act ? String(Math.min(1, Math.abs(dx) / COMMIT)) : "0";
        const now = past ? (dx < 0 ? "left" : "right") : null;
        if (now && now !== armed) haptic("tap");
        armed = now;
      }
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || id !== null) return;
      const { left: l, right: r } = actions.current;
      if (!l && !r) return;
      // Code blocks scroll sideways themselves; fields and buttons keep their own gestures.
      if ((e.target as HTMLElement).closest("pre, input, textarea, a")) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      dx = 0;
      swiping = false;
      armed = null;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!swiping) {
        // Mostly vertical: it's a scroll, leave it alone for good.
        if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
          id = null;
          return;
        }
        if (Math.abs(dx) < SLOP) return;
        swiping = true;
        node.setPointerCapture(e.pointerId);
        node.style.transition = "none";
      }
      paint();
    };

    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      if (!swiping) return;
      swiping = false;
      const { left: l, right: r } = actions.current;
      const act = dx < 0 ? l : r;
      const ease = prefersReducedMotion() ? "none" : "transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms";
      node.style.transition = ease;
      if (act && Math.abs(dx) >= COMMIT && e.type === "pointerup") {
        // Off it goes; the parent deals the next card and resetKey brings this wrapper home.
        node.style.transform = `translateX(${dx < 0 ? -120 : 120}%) rotate(${dx < 0 ? -14 : 14}deg)`;
        node.style.opacity = "0";
        act.run();
      } else {
        node.style.transform = "";
      }
      if (badge.current) badge.current.style.opacity = "0";
    };

    // A swipe that started on a choice button shouldn't also press it.
    const click = (e: MouseEvent) => {
      if (Math.abs(dx) >= SLOP) {
        e.preventDefault();
        e.stopPropagation();
        dx = 0;
      }
    };

    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    node.addEventListener("click", click, true);
    return () => {
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      node.removeEventListener("click", click, true);
    };
  }, []);

  return (
    <div ref={el} className="swipe relative z-10">
      {children}
      <div ref={badge} aria-hidden className="swipe-badge" style={{ opacity: 0 }} />
    </div>
  );
}
