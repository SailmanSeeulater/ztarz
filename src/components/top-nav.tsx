"use client";

import { TAB } from "@/components/page-transition";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  today: <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />,
  library: <path d="M5 4h4v16H5zM10 4h4v16h-4zM15.5 4.5l3.6-.9 3.4 15.6-3.6.8z" />,
  labs: <path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9" />,
  exams: <path d="M12 8v5l3 2M9 2h6M12 2v3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z" />,
  notes: <path d="M5 3h10l4 4v14H5zM15 3v4h4M8 12h8M8 16h5" />,
  progress: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
};

const TABS = [
  { href: "/", label: "Today", icon: I.today, match: (p: string) => p === "/" || p.startsWith("/focus") || p.startsWith("/drill") },
  { href: "/library", label: "Library", icon: I.library, match: (p: string) => p.startsWith("/library") || p.startsWith("/cards") },
  { href: "/labs", label: "Labs", icon: I.labs, match: (p: string) => p.startsWith("/labs") },
  { href: "/exams", label: "Exams", icon: I.exams, match: (p: string) => p.startsWith("/exams") },
  { href: "/notes", label: "Notes", icon: I.notes, match: (p: string) => p.startsWith("/notes") },
  {
    href: "/progress",
    label: "Progress",
    icon: I.progress,
    match: (p: string) => p.startsWith("/progress") || p.startsWith("/map") || p.startsWith("/week"),
  },
] as const;

type Variant = "bar" | "tabs";

/** The app's sections: a segmented control in the header on wider screens, a tab bar at the bottom on phones. */
export function TopNav({ variant }: { variant: Variant }) {
  const pathname = usePathname();
  // Signed out, every tab but Library just leads back here.
  if (pathname === "/sign-in") return null;
  return <TopNavView pathname={pathname} variant={variant} />;
}

/** The tabs themselves; with no pathname (while the URL is unknown) none is marked current. */
export function TopNavView({ pathname, variant }: { pathname: string | null; variant: Variant }) {
  if (variant === "bar")
    return (
      <nav aria-label="Sections" className="tabbar fixed inset-x-0 bottom-0 z-30 border-t border-sep/60 bg-bg/85 backdrop-blur-xl sm:hidden">
        <div className="grid grid-cols-6 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
          {TABS.map((t) => {
            const active = pathname !== null && t.match(pathname);
            return (
              <Link
                key={t.href}
                href={t.href}
                transitionTypes={TAB}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-lg py-1 text-[0.625rem] font-medium transition-colors ${
                  active ? "text-tint" : "text-label-2 active:text-label"
                }`}
              >
                <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.6} strokeLinecap="round" strokeLinejoin="round">
                  {t.icon}
                </svg>
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    );
  return (
    <nav aria-label="Sections" className="hidden rounded-[0.6rem] bg-group p-0.5 text-[0.8125rem] font-medium sm:flex">
      {TABS.map((t) => {
        const active = pathname !== null && t.match(pathname);
        return (
          <Link
            key={t.href}
            href={t.href}
            transitionTypes={TAB}
            aria-current={active ? "page" : undefined}
            className={`rounded-[0.5rem] px-3 py-1 text-center transition-colors duration-200 ${
              active ? "bg-group-2 text-label shadow-sm" : "text-label-2 hover:text-label"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
