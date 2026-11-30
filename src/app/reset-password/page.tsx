import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <div className="mx-auto max-w-sm pt-6">
      <h1 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.015em]">Reset your password</h1>
      <p className="mt-1 text-[0.9375rem] text-label-2">Choose a new one. Any other device you&apos;re signed in on is signed out.</p>
      <Suspense fallback={null}>
        <Reset searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Reset({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{10,64}$/.test(token)) {
    return (
      <p className="mt-6 rounded-2xl bg-group px-4 py-4 text-[0.9375rem]">
        This link is missing its code. Open the full reset link you were sent, or{" "}
        <Link href="/sign-in" className="text-tint">
          sign in
        </Link>
        .
      </p>
    );
  }
  return <ResetForm token={token} />;
}
