"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { TermHint } from "@/lib/search-index";
import { loadIndex } from "./command-palette";

const ENHANCED = "data-enh";
const MAX_TERMS_PER_BLOCK = 3;

/** Terms worth underlining: acronyms match exactly, words match in any case. */
function buildMatcher(terms: TermHint[]) {
  const byKey = new Map<string, TermHint>();
  const parts: string[] = [];
  for (const t of terms.toSorted((a, b) => b.term.length - a.term.length)) {
    if (t.term.length < 2) continue;
    const key = t.term.toLowerCase();
    if (byKey.has(key)) continue;
    byKey.set(key, t);
    parts.push(t.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  }
  if (parts.length === 0) return null;
  // Word edges that also work for terms like "Node.js" and "C++".
  const re = new RegExp(`(?<![\\w.])(${parts.join("|")})(?![\\w])`, "gi");
  return { re, byKey };
}

/** Wraps the first mention of a few glossary terms in one block of card text. */
function markTerms(block: Element, m: NonNullable<ReturnType<typeof buildMatcher>>) {
  const seen = new Set<string>();
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest("pre, code, a, button, h1, h2, h3, .gl-term, kbd") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
  for (const node of nodes) {
    if (seen.size >= MAX_TERMS_PER_BLOCK) break;
    const text = node.data;
    m.re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = m.re.exec(text))) {
      const hit = match[1];
      const t = m.byKey.get(hit.toLowerCase());
      // Acronyms (all capitals) must match exactly: "OS" yes, "os" no.
      if (!t || seen.has(t.id) || (t.term === t.term.toUpperCase() && hit !== t.term)) continue;
      seen.add(t.id);
      const before = node.splitText(match.index);
      before.splitText(hit.length);
      const span = document.createElement("span");
      span.className = "gl-term";
      span.tabIndex = 0;
      span.dataset.gl = t.id;
      span.textContent = hit;
      before.replaceWith(span);
      break; // the rest of this text node has moved; carry on with the next one
    }
  }
}

function addCopyButton(pre: HTMLPreElement) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-code";
  btn.textContent = "Copy";
  btn.setAttribute("aria-label", "Copy code");
  btn.addEventListener("click", async (e) => {
    e.stopPropagation();
    const code = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code.replace(/\n$/, ""));
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Couldn't copy";
    }
    setTimeout(() => (btn.textContent = "Copy"), 1500);
  });
  pre.append(btn);
}

/**
 * Small upgrades to rendered card text, wherever it appears: a Copy button on every code block,
 * and a dotted underline on glossary terms that shows the definition on hover or tap.
 */
export function ContentEnhancer() {
  const [hint, setHint] = useState<{ t: TermHint; x: number; y: number; below: boolean } | null>(null);
  const terms = useRef<Map<string, TermHint>>(new Map());

  useEffect(() => {
    let matcher: ReturnType<typeof buildMatcher> = null;
    let wanted = false;

    const enhance = () => {
      for (const pre of document.querySelectorAll<HTMLPreElement>(`.card-md pre:not([${ENHANCED}]), .note-md pre:not([${ENHANCED}])`)) {
        pre.setAttribute(ENHANCED, "");
        addCopyButton(pre);
      }
      const blocks = document.querySelectorAll(`.card-md:not([${ENHANCED}])`);
      if (blocks.length === 0) return;
      if (!matcher) {
        if (!wanted) {
          wanted = true;
          loadIndex().then(
            (idx) => {
              matcher = buildMatcher(idx.terms);
              terms.current = new Map(idx.terms.map((t) => [t.id, t]));
              enhance();
            },
            () => {},
          );
        }
        return;
      }
      for (const b of blocks) {
        b.setAttribute(ENHANCED, "");
        // Not inside the glossary itself, and never in an answer choice you still have to pick.
        if (b.closest("[data-no-gloss], button")) continue;
        markTerms(b, matcher);
      }
    };

    enhance();
    let queued = false;
    const obs = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        enhance();
      });
    });
    obs.observe(document.body, { childList: true, subtree: true });

    const show = (el: HTMLElement) => {
      const t = terms.current.get(el.dataset.gl!);
      if (!t) return;
      const r = el.getBoundingClientRect();
      const below = r.top < 180;
      setHint({ t, x: Math.min(Math.max(r.left + r.width / 2, 170), window.innerWidth - 170), y: below ? r.bottom + 8 : r.top - 8, below });
    };
    const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>(".gl-term") : null);
    const over = (e: Event) => {
      const el = target(e);
      if (el) show(el);
    };
    const out = (e: MouseEvent) => {
      const el = target(e);
      const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (el && !to?.closest(".gl-term, .gl-pop")) setHint(null);
    };
    const click = (e: Event) => {
      const el = target(e);
      if (el) show(el);
      else if (!(e.target instanceof Element && e.target.closest(".gl-pop"))) setHint(null);
    };
    const hide = () => setHint(null);
    document.addEventListener("mouseover", over);
    document.addEventListener("mouseout", out);
    document.addEventListener("focusin", over);
    document.addEventListener("click", click);
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      obs.disconnect();
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mouseout", out);
      document.removeEventListener("focusin", over);
      document.removeEventListener("click", click);
      window.removeEventListener("scroll", hide);
    };
  }, []);

  if (!hint) return null;
  return (
    <div
      role="tooltip"
      className="gl-pop fixed z-50 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-sep bg-group p-3.5 text-[0.875rem] text-label shadow-2xl"
      style={{ left: hint.x, top: hint.y, translate: hint.below ? "-50% 0" : "-50% -100%" }}
      onMouseLeave={() => setHint(null)}
    >
      <p className="font-semibold">
        {hint.t.term}
        {hint.t.aka && <span className="font-normal text-label-2"> · {hint.t.aka}</span>}
      </p>
      <p className="mt-1 text-label-2">{hint.t.short}</p>
      <Link href={`/library/glossary#t-${hint.t.id}`} className="mt-2 inline-block text-[0.8125rem] font-medium text-tint" onClick={() => setHint(null)}>
        Open in glossary ›
      </Link>
    </div>
  );
}
