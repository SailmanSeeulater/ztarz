"use server";

import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { passwordProblem } from "@/lib/password";
import { getCurrentUser } from "@/lib/session";
import { createInvite, createResetToken, InviteLimitError, MAX_OPEN_INVITES, revokeInvite } from "@/server/invites";
import { allow, TOO_MANY } from "@/server/rate-limit";

export type FormState = { error?: string; ok?: string; link?: string };

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  const currentPassword = String(formData.get("current") ?? "");
  const newPassword = String(formData.get("next") ?? "");
  if (!allow(`change-password:${me.id}`, 5, 15 * 60_000)) return { error: TOO_MANY };
  const weak = passwordProblem(newPassword);
  if (weak) return { error: weak };
  try {
    await auth.api.changePassword({ body: { currentPassword, newPassword, revokeOtherSessions: true }, headers: await headers() });
  } catch (e) {
    if (e instanceof APIError) return { error: "Your current password isn't right." };
    throw e;
  }
  return { ok: "Password changed. Your other devices are signed out." };
}

/** Deletes your account and everything in it, after checking your password. The owner can't. */
export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  if (me.owner) return { error: "The owner's account can't be deleted from here." };
  if (String(formData.get("confirm") ?? "").trim().toLowerCase() !== "delete") return { error: "Type delete to confirm." };
  if (!allow(`delete-account:${me.id}`, 5, 15 * 60_000)) return { error: TOO_MANY };
  const h = await headers();
  try {
    await auth.api.verifyPassword({ body: { password: String(formData.get("password") ?? "") }, headers: h });
  } catch (e) {
    if (e instanceof APIError) return { error: "That password isn't right." };
    throw e;
  }
  await auth.api.signOut({ headers: h });
  // Progress, notes, exams, stars, sessions: every table cascades from the user row.
  await db.delete(user).where(eq(user.id, me.id));
  redirect("/sign-in?deleted=1");
}

async function requireOwner() {
  const me = await getCurrentUser();
  if (!me.owner) throw new Error("Only the owner can do that.");
  return me;
}

export async function newInvite(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireOwner();
  try {
    const row = await createInvite(me.id, String(formData.get("note") ?? ""));
    revalidatePath("/account");
    return { ok: "Invite ready. It works once, for 14 days.", link: `/sign-up?invite=${row.code}` };
  } catch (e) {
    if (e instanceof InviteLimitError) return { error: `You have ${MAX_OPEN_INVITES} unused invites already. Withdraw some first.` };
    throw e;
  }
}

export async function withdrawInvite(formData: FormData) {
  await requireOwner();
  await revokeInvite(String(formData.get("code") ?? ""));
  revalidatePath("/account");
}

export async function resetLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireOwner();
  const id = String(formData.get("userId") ?? "");
  if (!id || id === me.id) return { error: "Change your own password above instead." };
  const [member] = await db.select({ id: user.id }).from(user).where(eq(user.id, id));
  if (!member) return { error: "That account no longer exists." };
  return { link: `/reset-password?token=${await createResetToken(member.id)}` };
}
