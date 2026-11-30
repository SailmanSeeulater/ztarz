import type { InputHTMLAttributes, ReactNode } from "react";

/** iOS inset grouped fields: one rounded group, rows split by a hairline inset to the text. */
export function FieldGroup({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-group focus-within:ring-2 focus-within:ring-tint [&>label:not(:last-child)]:border-b [&>label:not(:last-child)]:border-sep">
      {children}
    </div>
  );
}

export function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="ml-4 flex items-center gap-3 pr-4">
      <span className="w-24 shrink-0 text-[0.9375rem]">{label}</span>
      <input
        {...props}
        className="min-w-0 flex-1 bg-transparent py-3 text-[0.9375rem] text-label outline-none placeholder:text-label-2"
      />
    </label>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="px-1 text-sm text-bad">
      {children}
    </p>
  );
}

export function SubmitButton({ pending, children, tone = "tint" }: { pending: boolean; children: ReactNode; tone?: "tint" | "bad" }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={`w-full rounded-xl px-4 py-3 text-[0.9375rem] font-semibold transition-[opacity,transform] hover:opacity-90 active:scale-[0.99] disabled:opacity-60 ${
        tone === "bad" ? "bg-bad text-white" : "bg-tint text-tint-ink"
      }`}
    >
      {children}
    </button>
  );
}
