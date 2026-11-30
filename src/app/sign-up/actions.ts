"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { passwordProblem } from "@/lib/password";
import { claimInvite, INVITE_CODE, inviteStatus, markInviteUsed, releaseInvite } from "@/server/invites";
import { allow, clientIp, TOO_MANY } from "@/server/rate-limit";

export type SignUpState = { error?: string; name?: string; email?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INVITE_PROBLEM = {
  used: "This invite has already been used. Ask for a new one.",
  expired: "This invite has expired. Ask for a new one.",
  unknown: "That invite link isn't valid. Check you copied all of it.",
} as const;

/**
 * Makes an account with a valid invite, then signs you in. Better Auth's public sign-up stays
 * off; this goes through its internal adapter, the same calls its sign-up route makes.
 */
export async function signUp(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const code = String(formData.get("invite") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const back = { name, email };

  if (!allow(`sign-up:${await clientIp()}`, 10, 60 * 60_000)) return { error: TOO_MANY, ...back };
  if (!INVITE_CODE.test(code)) return { error: INVITE_PROBLEM.unknown, ...back };
  if (!name) return { error: "Enter your name.", ...back };
  if (!EMAIL.test(email) || email.length > 254) return { error: "Enter a valid email address.", ...back };
  const weak = passwordProblem(password);
  if (weak) return { error: weak, ...back };

  const { status } = await inviteStatus(code);
  if (status !== "ok") return { error: INVITE_PROBLEM[status], ...back };

  const ctx = await auth.$context;
  if (await ctx.internalAdapter.findUserByEmail(email)) {
    return { error: "There's already an account with that email. Sign in instead.", ...back };
  }
  if (!(await claimInvite(code))) return { error: INVITE_PROBLEM.used, ...back };

  try {
    const user = await ctx.internalAdapter.createUser({ email, name, emailVerified: false }, { method: "email-password" });
    await ctx.internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: await ctx.password.hash(password),
    });
    await markInviteUsed(code, user.id);
  } catch (e) {
    await releaseInvite(code);
    throw e;
  }

  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch (e) {
    if (e instanceof APIError) redirect("/sign-in");
    throw e;
  }
  redirect("/");
}
