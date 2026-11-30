"use client";

import { useActionState } from "react";
import { Field, FieldGroup, FormError, SubmitButton } from "@/components/form-group";
import { MIN_PASSWORD } from "@/lib/password";
import { resetPassword, type ResetState } from "./actions";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPassword, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="token" value={token} />
      <FieldGroup>
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          placeholder={`${MIN_PASSWORD}+ characters`}
        />
      </FieldGroup>
      <FormError>{state.error}</FormError>
      <SubmitButton pending={pending}>{pending ? "Saving…" : "Set new password"}</SubmitButton>
    </form>
  );
}
