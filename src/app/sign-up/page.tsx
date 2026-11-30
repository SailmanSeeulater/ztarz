import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { inviteStatus } from "@/server/invites";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <div className="mx-auto max-w-sm pt-6">
      <section className="pass px-5 pt-4 pb-5" data-hue="2">
        <p className="text-[0.9375rem] font-bold tracking-tight">ztarz</p>
        <h1 className="mt-8 text-[1.625rem] leading-tight font-semibold tracking-[-0.015em]">You&apos;re invited</h1>
        <p className="mt-1 text-[var(--ink-2)]">A daily drill for developer fundamentals, on a spaced-repetition schedule.</p>
        <dl className="mt-5 flex gap-7">
          <div>
            <dt className="field-label">Session</dt>
            <dd className="mt-0.5 text-[0.9375rem] font-medium">About 20 min</dd>
          </div>
          <div>
            <dt className="field-label">Cost</dt>
            <dd className="mt-0.5 text-[0.9375rem] font-medium">Free</dd>
          </div>
        </dl>
      </section>
      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-2xl bg-group" />}>
        <Invite searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Invite({ searchParams }: { searchParams: PageProps<"/sign-up">["searchParams"] }) {
  const { invite } = await searchParams;
  await connection(); // the invite's state is checked against the clock, at request time
  const code = typeof invite === "string" ? invite : "";
  const { status } = code ? await inviteStatus(code) : { status: "missing" as const };

  if (status !== "ok") {
    const why = {
      missing: "ztarz is invite-only. Open the invite link you were sent, or ask the owner for one.",
      unknown: "That invite link isn't valid. Check you copied all of it.",
      used: "This invite has already been used. If that wasn't you, ask for a new one.",
      expired: "This invite has expired. Ask for a new one.",
    }[status];
    return (
      <div className="mt-6 rounded-2xl bg-group px-4 py-4 text-[0.9375rem]">
        <p>{why}</p>
        <p className="mt-3 text-label-2">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-tint">
            Sign in
          </Link>
        </p>
      </div>
    );
  }
  return (
    <>
      <SignUpForm invite={code} />
      <p className="mt-6 text-center text-[0.875rem] text-label-2">
        Already have an account?{" "}
        <Link href="/sign-in" className="text-tint">
          Sign in
        </Link>
      </p>
    </>
  );
}
