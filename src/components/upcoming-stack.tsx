import type { ModuleId } from "@/lib/content/schema";
import { hueFor } from "./pass";

/** The next few cards, tucked under the open pass like a wallet's stack, each in its module's colour. */
export function UpcomingStack({ modules }: { modules: ModuleId[] }) {
  return (
    <div aria-hidden className="relative -mt-3">
      {modules.slice(0, 3).map((m, i) => (
        <div
          key={`${m}-${i}`}
          className="pass mx-auto h-5 rounded-t-none"
          data-hue={hueFor(m)}
          style={{
            width: `calc(100% - ${(i + 1) * 1.25}rem)`,
            marginTop: i === 0 ? 0 : "-0.75rem",
            zIndex: 9 - i,
            position: "relative",
            opacity: 1 - i * 0.18,
          }}
        />
      ))}
    </div>
  );
}
