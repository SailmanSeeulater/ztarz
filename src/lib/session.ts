import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { isOwner } from "@/server/owner";
import { auth } from "./auth";

/** Data Access Layer entry point: the signed-in user, or a redirect to /sign-in. */
export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const { id, name, email, createdAt } = session.user;
  return { id, name, email, createdAt, owner: await isOwner(id) };
});

/** The same, for owner-only pages: anyone else gets "not found". */
export async function getOwner() {
  const me = await getCurrentUser();
  if (!me.owner) notFound();
  return me;
}
