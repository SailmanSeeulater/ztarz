"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";
import { signOut } from "@/app/sign-in/actions";
import { SIZES, currentMotion, currentSize, setMotion, setSize, subscribeDisplay } from "@/lib/display";
import { setSoundOn, soundOn } from "@/lib/sound";
import { THEMES, THEME_STORAGE_KEY, applyTheme, type ThemeId } from "@/lib/themes";
import { CheckIcon, PassesIcon } from "./icons";

// The head script sets data-theme before paint; this reads it back and follows changes.
const subscribe = (onChange: () => void) => {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
};
const current = () => document.documentElement.getAttribute("data-theme");

function choose(id: ThemeId) {
  applyTheme(id);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Private mode or blocked storage: the theme still applies for this visit.
  }
}

const subscribeSound = (onChange: () => void) => {
  window.addEventListener("ztarz-sound", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("ztarz-sound", onChange);
    window.removeEventListener("storage", onChange);
  };
};

/**
 * A button in the top bar that opens a popover of the ten themes, each drawn as a small pass,
 * with the sound switch and sign out below them.
 */
export function ThemePicker() {
  const active = useSyncExternalStore(subscribe, current, () => null);
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => true);
  const size = useSyncExternalStore(subscribeDisplay, currentSize, () => "m");
  const motion = useSyncExternalStore(subscribeDisplay, currentMotion, () => "system");
  const groups = [
    { scheme: "dark", title: "Dark" },
    { scheme: "light", title: "Light" },
  ] as const;

  return (
    <>
      <button
        type="button"
        popoverTarget="theme-picker"
        aria-label="Theme"
        className="grid size-9 place-items-center rounded-full text-label-2 transition-colors hover:bg-group hover:text-label"
      >
        <PassesIcon />
      </button>
      <div
        id="theme-picker"
        popover="auto"
        className="theme-popover w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-sep bg-group p-4 text-label shadow-2xl"
      >
        <h2 className="text-[0.9375rem] font-semibold">Theme</h2>
        {groups.map((g) => (
          <fieldset key={g.scheme} className="mt-3">
            <legend className="text-xs font-medium text-label-2">{g.title}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {THEMES.filter((t) => t.scheme === g.scheme).map((t) => {
                const selected = active === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-theme={t.id}
                    aria-pressed={selected}
                    onClick={() => choose(t.id)}
                    className={`group relative rounded-xl bg-[var(--bg)] p-1.5 text-left transition-shadow ${
                      selected ? "ring-2 ring-[var(--tint)]" : "ring-1 ring-[var(--sep)] hover:ring-[var(--label-2)]"
                    }`}
                  >
                    <span className="pass flex h-12 items-end justify-between rounded-lg px-2.5 pb-1.5">
                      <span className="text-[0.8125rem] font-semibold">{t.name}</span>
                      {selected && <CheckIcon className="size-4" />}
                    </span>
                    <span className="mt-1.5 flex gap-1 px-0.5" aria-hidden>
                      <span className="h-1.5 flex-1 rounded-full" style={{ background: "var(--pass-2)" }} />
                      <span className="h-1.5 flex-1 rounded-full" style={{ background: "var(--pass-3)" }} />
                      <span className="h-1.5 flex-1 rounded-full" style={{ background: "var(--tint)" }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <fieldset className="mt-4">
          <legend className="text-xs font-medium text-label-2">Text size</legend>
          <div className="mt-2 grid grid-cols-4 rounded-[0.6rem] bg-group-2 p-0.5 text-[0.8125rem] font-medium">
            {SIZES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={size === s.id}
                aria-label={s.label}
                title={s.label}
                onClick={() => setSize(s.id)}
                className={`rounded-[0.5rem] py-1 transition-colors ${size === s.id ? "bg-bg text-label shadow-sm" : "text-label-2 hover:text-label"}`}
              >
                <span style={{ fontSize: `${0.75 + i * 0.125}rem` }}>Aa</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 overflow-hidden rounded-xl bg-group-2 text-[0.9375rem]">
          <label className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5">
            <span>Reduce motion</span>
            <Switch on={motion === "reduce"} onToggle={() => setMotion(motion === "reduce" ? "system" : "reduce")} />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-sep px-3.5 py-2.5">
            <span>Paper sounds and buzz</span>
            <Switch on={sound} onToggle={() => setSoundOn(!sound)} />
          </label>
          {/* Reads the URL, so it gets its own boundary rather than holding up the page shell. */}
          <Suspense fallback={null}>
            <SignOut />
          </Suspense>
        </div>
        <p className="mt-3 text-center text-xs text-label-2">
          Press <kbd className="kbd">?</kbd> for keyboard shortcuts, <kbd className="kbd">⌘K</kbd> to search
        </p>
      </div>
    </>
  );
}

function Switch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={`relative h-[1.625rem] w-[2.75rem] shrink-0 rounded-full transition-colors duration-200 ${on ? "bg-good" : "bg-sep"}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 size-[1.375rem] rounded-full bg-white shadow transition-transform duration-200 ease-[var(--ease-out-expo)] ${
          on ? "translate-x-[1.125rem]" : ""
        }`}
      />
    </button>
  );
}

function SignOut() {
  if (["/sign-in", "/sign-up", "/reset-password"].includes(usePathname())) return null;
  return (
    <form action={signOut} className="flex border-t border-sep">
      <Link href="/account" className="flex-1 px-3.5 py-2.5 text-label hover:bg-group">
        Account
      </Link>
      <button type="submit" className="flex-1 border-l border-sep px-3.5 py-2.5 text-left text-bad hover:bg-group">
        Sign out
      </button>
    </form>
  );
}
