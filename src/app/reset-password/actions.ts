"use server";

import { APIError } from "better-auth/api";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { passwordProblem } from "@/lib/password";
import { allow, clientIp, TOO_MANY } from "@/server/rate-limit";

export type ResetState = { error?: string };

/** Sets a new password from a reset link the owner made. Signs out every other device. */
export async function resetPassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!allow(`reset:${await clientIp()}`, 10, 60 * 60_000)) return { error: TOO_MANY };
  const weak = passwordProblem(password);
  if (weak) return { error: weak };
  try {
    await auth.api.resetPassword({ body: { token, newPassword: password } });
  } catch (e) {
    if (e instanceof APIError) return { error: "This reset link has expired or was already used. Ask for a new one." };
    throw e;
  }
  redirect("/sign-in?reset=1");
}
