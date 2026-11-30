"use client";

import { useState } from "react";

/** Shares the week as a picture where the device can (phones), otherwise downloads it. */
export function ShareRecap() {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const share = async () => {
    setState("busy");
    try {
      const res = await fetch("/week/recap");
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File([blob], "ztarz-week.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My week on ztarz" }).catch(() => {});
      } else {
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement("a"), { href: url, download: "ztarz-week.png" });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setState("idle");
    } catch {
      setState("failed");
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      disabled={state === "busy"}
      className="rounded-xl bg-[var(--ink)] px-4 py-2 text-[0.9375rem] font-semibold text-[var(--pass)] transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {state === "busy" ? "Making picture…" : state === "failed" ? "Couldn't make it. Try again" : "Share my week"}
    </button>
  );
}
