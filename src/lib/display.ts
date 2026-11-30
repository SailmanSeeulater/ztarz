/**
 * Display preferences kept in this browser: text size and motion. Applied to <html> as
 * data-size and data-motion before first paint (DISPLAY_SCRIPT), so nothing jumps.
 */
export const SIZES = [
  { id: "s", label: "Small" },
  { id: "m", label: "Default" },
  { id: "l", label: "Large" },
  { id: "xl", label: "Larger" },
] as const;
export type SizeId = (typeof SIZES)[number]["id"];
export type MotionId = "system" | "reduce";

const SIZE_KEY = "ztarz-size";
const MOTION_KEY = "ztarz-motion";

export const DISPLAY_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage.getItem(${JSON.stringify(SIZE_KEY)}),m=localStorage.getItem(${JSON.stringify(MOTION_KEY)});if(s)d.setAttribute("data-size",s);if(m==="reduce")d.setAttribute("data-motion","reduce")}catch(e){}})()`;

function save(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Blocked storage: it applies for this visit only.
  }
}

export function setSize(id: SizeId) {
  const d = document.documentElement;
  if (id === "m") d.removeAttribute("data-size");
  else d.setAttribute("data-size", id);
  save(SIZE_KEY, id === "m" ? null : id);
}
export const currentSize = (): SizeId => (document.documentElement.getAttribute("data-size") as SizeId | null) ?? "m";

export function setMotion(id: MotionId) {
  const d = document.documentElement;
  if (id === "reduce") d.setAttribute("data-motion", "reduce");
  else d.removeAttribute("data-motion");
  save(MOTION_KEY, id === "reduce" ? "reduce" : null);
}
export const currentMotion = (): MotionId =>
  document.documentElement.getAttribute("data-motion") === "reduce" ? "reduce" : "system";

/** Zen: hide the header and tabs while you work through cards. Not remembered between visits. */
export function setZen(on: boolean) {
  if (on) document.documentElement.setAttribute("data-zen", "");
  else document.documentElement.removeAttribute("data-zen");
}
export const zenOn = () => document.documentElement.hasAttribute("data-zen");

/** Follows changes to the display attributes on <html>, for useSyncExternalStore. */
export function subscribeDisplay(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-size", "data-motion", "data-zen"] });
  return () => obs.disconnect();
}
