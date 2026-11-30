"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setZen, zenOn } from "@/lib/display";
import { searchLibrary, type SearchItem } from "@/lib/search";
import type { TermHint } from "@/lib/search-index";

type Index = { items: SearchItem[]; terms: TermHint[] };

let indexPromise: Promise<Index> | null = null;
/** The public search index, fetched once per visit and shared by the palette and glossary hovers. */
export function loadIndex(): Promise<Index> {
  indexPromise ??= fetch("/api/index")
    .then((r) => (r.ok ? (r.json() as Promise<Index>) : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      indexPromise = null; // try again next time
      throw e;
    });
  return indexPromise;
}

type Action = { id: string; title: string; hint: string; keys?: string; run: (go: (href: string) => void) => void };

const ACTIONS: Action[] = [
  { id: "today", title: "Today", hint: "Your daily session", keys: "G T", run: (go) => go("/") },
  { id: "library", title: "Library", hint: "Every card by module", keys: "G L", run: (go) => go("/library") },
  { id: "glossary", title: "Glossary", hint: "Terms and acronyms", run: (go) => go("/library/glossary") },
  { id: "solutions", title: "LeetCode solutions", hint: "Step-by-step walk-throughs", run: (go) => go("/library/solutions") },
  { id: "labs", title: "Labs", hint: "Hands-on exercises", keys: "G A", run: (go) => go("/labs") },
  { id: "exams", title: "Exams", hint: "A timed paper", keys: "G E", run: (go) => go("/exams") },
  { id: "notes", title: "Notes", hint: "Your Markdown notes", keys: "G N", run: (go) => go("/notes") },
  { id: "progress", title: "Progress", hint: "Analytics and records", keys: "G P", run: (go) => go("/progress") },
  { id: "sky", title: "Curriculum sky", hint: "Every card as a star", run: (go) => go("/map") },
  { id: "log", title: "Activity log", hint: "Everything you've done", run: (go) => go("/progress/log") },
  { id: "missed", title: "Drill what I missed lately", hint: "Practice, not recorded", run: (go) => go("/drill") },
  { id: "starred", title: "Drill my starred cards", hint: "Practice, not recorded", run: (go) => go("/drill?m=starred") },
  { id: "focus", title: "Focus", hint: "Pick modules and new cards per day", run: (go) => go("/focus") },
  { id: "account", title: "Account", hint: "Password, invites, your data", run: (go) => go("/account") },
  { id: "zen", title: "Toggle zen mode", hint: "Hide the header while you study", keys: "Z", run: () => setZen(!zenOn()) },
];

const KIND_LABEL = { card: "Card", term: "Term", solution: "Solution" } as const;

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest("input, textarea, select, [contenteditable=true], [contenteditable='']");

/**
 * ⌘K (or Ctrl+K, or /) anywhere: jump to any page, card, term or solution. Also owns the other
 * global keys: G then a letter to switch section, Z for zen, ? for the list of shortcuts.
 */
export function CommandPalette() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Index | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);

  const open = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    help.current?.close();
    setQuery("");
    setActive(0);
    d.showModal();
    input.current?.focus();
    loadIndex().then(setIndex, () => setFailed(true));
  }, []);

  const go = useCallback(
    (href: string) => {
      dialog.current?.close();
      router.push(href);
    },
    [router],
  );

  // The header's search button asks for the palette with this event.
  useEffect(() => {
    const onOpen = () => open();
    window.addEventListener("ztarz-palette", onOpen);
    return () => window.removeEventListener("ztarz-palette", onOpen);
  }, [open]);

  useEffect(() => {
    let pendingG = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
        return;
      }
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (dialog.current?.open) return;
      const k = e.key.toLowerCase();
      if (pendingG && Date.now() - pendingG < 1200) {
        pendingG = 0;
        const to = { t: "/", l: "/library", a: "/labs", e: "/exams", n: "/notes", p: "/progress" }[k];
        if (to) {
          e.preventDefault();
          router.push(to);
        }
        return;
      }
      if (k === "/") {
        e.preventDefault();
        open();
      } else if (e.key === "?") {
        e.preventDefault();
        if (help.current?.open) help.current.close();
        else help.current?.showModal();
      } else if (k === "g") {
        pendingG = Date.now();
      } else if (k === "z") {
        setZen(!zenOn());
      } else if (e.key === "Escape" && zenOn()) {
        setZen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, router]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const actions = q
      ? ACTIONS.filter((a) => `${a.title} ${a.hint}`.toLowerCase().includes(q))
      : ACTIONS.slice(0, 8);
    const found = q && index ? searchLibrary(index.items, q, 30) : [];
    return [
      ...actions.map((a) => ({ key: `a-${a.id}`, title: a.title, sub: a.hint, tag: a.keys ?? "", run: () => a.run(go) })),
      ...found.map((f) => ({ key: f.href, title: f.title, sub: f.context, tag: KIND_LABEL[f.kind], run: () => go(f.href) })),
    ];
  }, [query, index, go]);

  const pick = (i: number) => results[i]?.run();

  return (
    <>
      <dialog
        ref={dialog}
        aria-label="Search and jump"
        className="palette m-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-sep bg-group p-0 text-label shadow-2xl"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="flex items-center gap-2 border-b border-sep px-4">
          <SearchGlyph />
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(results.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                pick(active);
              }
            }}
            placeholder="Search cards, terms, solutions, or jump to…"
            aria-label="Search"
            role="combobox"
            aria-expanded
            aria-controls="palette-results"
            aria-activedescendant={results[active] ? `pal-${active}` : undefined}
            className="h-13 w-full bg-transparent text-[1rem] outline-none placeholder:text-label-2"
          />
          <kbd className="kbd shrink-0">esc</kbd>
        </div>
        <ul id="palette-results" role="listbox" className="max-h-[55vh] overflow-y-auto py-1.5">
          {results.map((r, i) => (
            <li
              key={r.key}
              id={`pal-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => setActive(i)}
              onClick={() => pick(i)}
              className="mx-1.5 flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 aria-selected:bg-group-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9375rem]">{r.title}</span>
                <span className="block truncate text-[0.75rem] text-label-2">{r.sub}</span>
              </span>
              {r.tag && <span className="shrink-0 text-[0.6875rem] font-semibold tracking-wide text-label-2 uppercase">{r.tag}</span>}
            </li>
          ))}
          {query.trim() && results.length === 0 && (
            <li className="px-4 py-6 text-center text-[0.9375rem] text-label-2">
              {failed ? "Couldn't load the index. Check your connection." : index ? "Nothing matches." : "Loading…"}
            </li>
          )}
        </ul>
      </dialog>

      <dialog
        ref={help}
        aria-label="Keyboard shortcuts"
        className="palette m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-sep bg-group p-5 text-label shadow-2xl"
        onClick={(e) => e.target === help.current && help.current?.close()}
      >
        <h2 className="text-[1.0625rem] font-semibold">Keyboard shortcuts</h2>
        {SHORTCUTS.map((g) => (
          <section key={g.title} className="mt-4">
            <h3 className="text-xs font-medium text-label-2">{g.title}</h3>
            <dl className="mt-1.5 space-y-1.5 text-[0.9375rem]">
              {g.keys.map(([k, what]) => (
                <div key={what} className="flex items-center justify-between gap-4">
                  <dt>{what}</dt>
                  <dd className="flex shrink-0 gap-1">
                    {k.split(" ").map((x) => (
                      <kbd key={x} className="kbd">
                        {x}
                      </kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </dialog>
    </>
  );
}

const SHORTCUTS: { title: string; keys: [string, string][] }[] = [
  {
    title: "Anywhere",
    keys: [
      ["⌘K", "Search and jump"],
      ["/", "Search"],
      ["G T", "Today"],
      ["G L", "Library"],
      ["G E", "Exams"],
      ["G P", "Progress"],
      ["Z", "Zen mode"],
      ["?", "This list"],
    ],
  },
  {
    title: "While answering",
    keys: [
      ["1 2 3 4", "Pick a rating"],
      ["Enter", "Next (drill)"],
      ["Y N", "Knew it / didn't (drill)"],
    ],
  },
  { title: "Reading cards", keys: [["← →", "Previous and next card"]] },
];

function SearchGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0 text-label-2" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

/** The header's search button: a magnifier, with the shortcut on wider screens. */
export function SearchButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("ztarz-palette"))}
      aria-label="Search (⌘K)"
      title="Search (⌘K)"
      className="grid size-9 place-items-center rounded-full text-label-2 transition-colors hover:bg-group hover:text-label"
    >
      <SearchGlyph />
    </button>
  );
}
