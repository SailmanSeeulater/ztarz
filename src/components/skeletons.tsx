/** Loading placeholders in the shape of what's about to arrive, so nothing jumps when it does. */

const Bar = ({ className = "" }: { className?: string }) => <span className={`skel block ${className}`} />;

/** A card pass: badge and module, title, a couple of fields, then either choices or body lines. */
export function PassSkeleton({ className = "", choices = 4 }: { className?: string; choices?: number }) {
  return (
    <div aria-hidden className={`pass ${className}`}>
      <div className="flex items-center gap-2.5 px-5 pt-4">
        <Bar className="h-8 w-10 rounded-lg" />
        <Bar className="h-4 w-32" />
      </div>
      <div className="space-y-2.5 px-5 pt-6">
        <Bar className="h-6 w-4/5" />
        <Bar className="h-6 w-1/2" />
      </div>
      <div className="flex gap-7 px-5 pt-5">
        <Bar className="h-8 w-16" />
        <Bar className="h-8 w-24" />
      </div>
      <div className="mt-5 space-y-2 border-t border-[var(--well-strong)] px-5 py-5">
        <Bar className="h-4 w-full" />
        <Bar className="mb-4 h-4 w-2/3" />
        {Array.from({ length: choices }, (_, i) => (
          <Bar key={i} className="h-12 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/** A grouped list, as on Notes, Exams and the Log. */
export function ListSkeleton({ rows = 5, className = "" }: { rows?: number; className?: string }) {
  return (
    <div aria-hidden className={`overflow-hidden rounded-2xl bg-group ${className}`}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-sep px-4 py-3 last:border-b-0">
          <Bar className="size-6 shrink-0 rounded-full" />
          <Bar className={`h-4 ${["w-1/2", "w-2/3", "w-2/5", "w-3/5"][i % 4]}`} />
          <Bar className="ml-auto h-3.5 w-12" />
        </div>
      ))}
    </div>
  );
}

/** The Progress overview: the all-time pass with its heatmap, then a chart. */
export function ProgressSkeleton() {
  return (
    <div aria-hidden className="mt-6 space-y-9">
      <div className="pass px-5 pt-4 pb-5" data-hue="3">
        <Bar className="h-4 w-20" />
        <div className="mt-5 grid grid-cols-2 gap-x-7 gap-y-4 sm:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Bar key={i} className="h-9 w-20" />
          ))}
        </div>
        <Bar className="mt-6 h-24 w-full" />
      </div>
      <div>
        <Bar className="h-6 w-44" />
        <Bar className="mt-3 h-32 w-full rounded-2xl" />
      </div>
      <div>
        <Bar className="h-6 w-28" />
        <ListSkeleton rows={4} className="mt-3" />
      </div>
    </div>
  );
}

/** A form-ish page (Focus, a note): a heading line and a few blocks. */
export function BlocksSkeleton({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`space-y-3 ${className}`}>
      <Bar className="h-10 w-full rounded-2xl" />
      <Bar className="h-24 w-full rounded-2xl" />
      <Bar className="h-56 w-full rounded-2xl" />
    </div>
  );
}
