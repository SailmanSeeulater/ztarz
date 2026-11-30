/**
 * Short buzzes on phones that support the Vibration API (Android; iOS Safari ignores it).
 * Follows the sound switch: someone who muted the app doesn't want it buzzing either.
 */
import { soundOn } from "./sound";

const PATTERNS: Record<"tap" | "right" | "wrong" | "done", number[]> = {
  tap: [8],
  right: [10, 40, 14],
  wrong: [28, 50, 28],
  done: [12, 60, 12, 60, 24],
};

export function haptic(kind: keyof typeof PATTERNS) {
  if (typeof navigator === "undefined" || !("vibrate" in navigator) || !soundOn()) return;
  // Browsers refuse to buzz before the first real tap, and log an error if asked.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate(PATTERNS[kind]);
  } catch {
    // Some browsers throw without a user gesture; a missing buzz is fine.
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  // Either the system setting or ztarz's own "Reduce motion" switch.
  return (
    document.documentElement.getAttribute("data-motion") === "reduce" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
