"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { allow, clientIp, TOO_MANY } from "@/server/rate-limit";

// `email` is echoed back so the field survives React's post-action form reset.
export type SignInState = { error?: string; email?: string };

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };
  // Per address and per account, so neither one machine nor many can grind through passwords.
  const ip = await clientIp();
  if (!allow(`sign-in:${ip}`, 30, 15 * 60_000) || !allow(`sign-in:${email.toLowerCase()}`, 10, 15 * 60_000)) {
    return { error: TOO_MANY, email };
  }

  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch (e) {
    if (e instanceof APIError) return { error: "Wrong email or password.", email };
    throw e;
  }
  redirect("/");
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}
