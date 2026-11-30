"use client";

import { useActionState, useState } from "react";
import { Field, FieldGroup, FormError, SubmitButton } from "@/components/form-group";
import { MIN_PASSWORD } from "@/lib/password";
import { changePassword, deleteAccount, newInvite, resetLink, type FormState } from "./actions";

function Ok({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="status" className="px-1 text-sm text-good">
      {children}
    </p>
  );
}

/** A full link you can copy in one tap, to send over whatever chat you use. */
function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  return (
    <div className="flex items-center gap-2 rounded-xl bg-group-2 py-1.5 pr-1.5 pl-3">
      <input
        readOnly
        value={url}
        aria-label="Link"
        onFocus={(e) => e.currentTarget.select()}
        className="min-w-0 flex-1 bg-transparent font-mono text-[0.8125rem] outline-none"
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {}
        }}
        className="shrink-0 rounded-lg bg-tint px-3 py-1.5 text-[0.8125rem] font-semibold text-tint-ink"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  return (
    <form action={action} className="space-y-3">
      <FieldGroup>
        <Field label="Current" name="current" type="password" autoComplete="current-password" required />
        <Field
          label="New"
          name="next"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          placeholder={`${MIN_PASSWORD}+ characters`}
        />
      </FieldGroup>
      <FormError>{state.error}</FormError>
      <Ok>{state.ok}</Ok>
      <SubmitButton pending={pending}>{pending ? "Saving…" : "Change password"}</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="space-y-3">
      <FieldGroup>
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Field label="Type delete" name="confirm" autoComplete="off" required placeholder="delete" />
      </FieldGroup>
      <FormError>{state.error}</FormError>
      <SubmitButton pending={pending} tone="bad">
        {pending ? "Deleting…" : "Delete my account"}
      </SubmitButton>
    </form>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(newInvite, {});
  return (
    <form action={action} className="space-y-3">
      <div className="flex gap-2">
        <input
          name="note"
          maxLength={60}
          placeholder="Who it's for (only you see this)"
          aria-label="Who it's for"
          className="min-w-0 flex-1 rounded-xl bg-group px-3.5 py-2.5 text-[0.9375rem] outline-none placeholder:text-label-2 focus-visible:ring-2 focus-visible:ring-tint"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-xl bg-tint px-4 py-2.5 text-[0.9375rem] font-semibold text-tint-ink disabled:opacity-60"
        >
          {pending ? "Making…" : "New invite"}
        </button>
      </div>
      <FormError>{state.error}</FormError>
      {state.link && (
        <div className="space-y-1.5">
          <CopyLink path={state.link} />
          <Ok>{state.ok}</Ok>
        </div>
      )}
    </form>
  );
}

export function ResetLinkButton({ userId, name }: { userId: string; name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetLink, {});
  return (
    <form action={action} className="mt-2 space-y-1.5">
      <input type="hidden" name="userId" value={userId} />
      {state.link ? (
        <>
          <CopyLink path={state.link} />
          <p className="px-1 text-[0.75rem] text-label-2">Send this to {name}. It works once, for 24 hours.</p>
        </>
      ) : (
        <button type="submit" disabled={pending} className="text-[0.8125rem] font-medium text-tint disabled:opacity-60">
          {pending ? "Making…" : "Make a password reset link"}
        </button>
      )}
      <FormError>{state.error}</FormError>
    </form>
  );
}
