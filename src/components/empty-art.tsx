/** Small line drawings for empty states, in the current text colour. Decorative only. */

const ART = {
  // A crescent moon with stars: nothing left for today.
  moon: (
    <>
      <path d="M44 14a20 20 0 1 0 14 26A16 16 0 0 1 44 14z" />
      <path d="M14 14v6M11 17h6M54 52v4M52 54h4M20 50v3M18.5 51.5h3" />
    </>
  ),
  // An open notebook with a pencil.
  notebook: (
    <>
      <path d="M8 16c8-3 16-3 24 2 8-5 16-5 24-2v34c-8-3-16-3-24 2-8-5-16-5-24-2z" />
      <path d="M32 18v34M14 26h12M14 32h12M14 38h8M38 26h12M38 32h8" />
    </>
  ),
  // A stopwatch.
  stopwatch: (
    <>
      <circle cx="32" cy="36" r="20" />
      <path d="M28 10h8M32 10v6M32 36l8-8M48 18l3-3" />
    </>
  ),
  // A path of footprints: the log.
  steps: (
    <>
      <ellipse cx="18" cy="46" rx="5" ry="7" />
      <ellipse cx="30" cy="34" rx="5" ry="7" />
      <ellipse cx="42" cy="22" rx="5" ry="7" />
      <path d="M50 10l4 4-4 4" />
    </>
  ),
} as const;

export function EmptyState({
  art,
  title,
  children,
  className = "",
}: {
  art: keyof typeof ART;
  title: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`fx-rise flex flex-col items-center rounded-2xl bg-group px-6 py-8 text-center ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className="empty-art size-16 text-tint"
      >
        {ART[art]}
      </svg>
      <p className="mt-3 text-[1.0625rem] font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-[42ch] text-[0.9375rem] text-label-2">{children}</p>}
    </div>
  );
}
