import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <div className="mx-auto max-w-sm pt-6">
      <section className="pass px-5 pt-4 pb-5" data-hue="1">
        <p className="text-[0.9375rem] font-bold tracking-tight">ztarz</p>
        <h1 className="mt-8 text-[1.625rem] leading-tight font-semibold tracking-[-0.015em]">Sign in</h1>
        <p className="mt-1 text-[var(--ink-2)]">Your daily session is waiting.</p>
        <dl className="mt-5 flex gap-7">
          <div>
            <dt className="field-label">Session</dt>
            <dd className="mt-0.5 text-[0.9375rem] font-medium">About 20 min</dd>
          </div>
          <div>
            <dt className="field-label">Schedule</dt>
            <dd className="mt-0.5 text-[0.9375rem] font-medium">Spaced repetition</dd>
          </div>
        </dl>
      </section>
      <Suspense fallback={null}>
        <Notice searchParams={searchParams} />
      </Suspense>
      <SignInForm />
      <p className="mt-6 px-1 text-center text-[0.8125rem] text-label-2">
        ztarz is invite-only: open the invite link you were sent to make an account. Forgot your password? Ask whoever invited
        you for a reset link.
      </p>
    </div>
  );
}

async function Notice({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const sp = await searchParams;
  const text = sp.reset ? "Password changed. Sign in with your new one." : sp.deleted ? "Your account and its data are deleted." : null;
  if (!text) return null;
  return (
    <p role="status" className="mt-4 rounded-2xl bg-group px-4 py-3 text-[0.9375rem]">
      {text}
    </p>
  );
}
