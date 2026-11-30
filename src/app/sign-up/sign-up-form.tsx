"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, FieldGroup, FormError, SubmitButton } from "@/components/form-group";
import { MIN_PASSWORD } from "@/lib/password";
import { signUp, type SignUpState } from "./actions";

export function SignUpForm({ invite }: { invite: string }) {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="invite" value={invite} />
      <FieldGroup>
        <Field label="Name" name="name" autoComplete="name" required maxLength={60} defaultValue={state.name} key={`n${state.name}`} />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          defaultValue={state.email}
          key={`e${state.email}`}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          placeholder={`${MIN_PASSWORD}+ characters`}
        />
      </FieldGroup>
      <FormError>{state.error}</FormError>
      <SubmitButton pending={pending}>{pending ? "Creating your account…" : "Create account"}</SubmitButton>
      <p className="px-1 text-[0.8125rem] text-label-2">
        By creating an account you agree to how ztarz keeps your data, set out in the{" "}
        <Link href="/privacy" className="text-tint">
          privacy note
        </Link>
        . There&apos;s no email: if you forget your password, ask whoever invited you for a reset link.
      </p>
    </form>
  );
}
