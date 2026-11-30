"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { FORWARD } from "./page-transition";

const KEY = "ztarz-last-card";

/** Notes the card you're reading, so Today can offer to take you back to it. */
export function RememberCard({ id, title }: { id: string; title: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ id, title, at: Date.now() }));
    } catch {
      // Nothing to resume next time; fine.
    }
  }, [id, title]);
  return null;
}

const WEEK = 7 * 86_400_000;
/** The saved entry as a string (stable for useSyncExternalStore), or null if missing or over a week old. */
const read = () => {
  try {
    const raw = localStorage.getItem(KEY);
    const at = raw ? Number(JSON.parse(raw)?.at) : 0;
    return raw && Date.now() - at < WEEK ? raw : null;
  } catch {
    return null;
  }
};
const noop = () => () => {};

/** "Continue reading: <card>" for a card read in the last week. */
export function ResumeChip() {
  const raw = useSyncExternalStore(noop, read, () => null);
  if (!raw) return null;
  let last: { id: string; title: string; at: number };
  try {
    last = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!last?.id) return null;
  return (
    <Link
      href={`/cards/${last.id}`}
      transitionTypes={FORWARD}
      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-group px-3 py-1 text-[0.8125rem] font-medium hover:bg-group-2"
    >
      <span className="shrink-0 text-label-2">Continue reading</span>
      <span className="truncate text-tint">{last.title}</span>
    </Link>
  );
}
