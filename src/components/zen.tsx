"use client";

import { useSyncExternalStore } from "react";
import { setZen, subscribeDisplay, zenOn } from "@/lib/display";

const useZen = () => useSyncExternalStore(subscribeDisplay, zenOn, () => false);

/** While zen is on, the only way back besides Z or Esc: a quiet button in the corner. */
export function ZenExit() {
  if (!useZen()) return null;
  return (
    <button
      type="button"
      onClick={() => setZen(false)}
      className="fx-rise fixed top-[max(0.75rem,env(safe-area-inset-top))] right-4 z-40 rounded-full bg-group/90 px-3.5 py-1.5 text-[0.8125rem] font-medium text-label-2 shadow-lg backdrop-blur hover:text-label"
    >
      Exit zen <kbd className="kbd ml-1">Z</kbd>
    </button>
  );
}

/** The switch shown under a session: hide everything but the cards. */
export function ZenToggle() {
  const on = useZen();
  if (on) return null;
  return (
    <button type="button" onClick={() => setZen(true)} className="text-xs font-medium text-tint hover:opacity-80">
      Zen mode
    </button>
  );
}
