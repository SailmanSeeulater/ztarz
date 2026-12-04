import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ListSkeleton } from "@/components/skeletons";
import { signOut } from "@/app/sign-in/actions";
import { appTimeZone } from "@/lib/srs/day";
import { getCurrentUser } from "@/lib/session";
import { listInvites, listMembers } from "@/server/invites";
import { withdrawInvite } from "./actions";
import { ChangePasswordForm, DeleteAccountForm, InviteForm, ResetLinkButton } from "./forms";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-[2.125rem] leading-tight font-bold tracking-[-0.02em]">Account</h1>
      <Suspense fallback={<ListSkeleton rows={4} className="mt-6" />}>
        <Account />
      </Suspense>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="px-1 text-[1.0625rem] font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 mb-3 px-1 text-[0.875rem] text-label-2">{hint}</p>}
      <div className={hint ? "" : "mt-3"}>{children}</div>
    </section>
  );
}

async function Account() {
  const me = await getCurrentUser();
  const fmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: appTimeZone() });
  const [invites, members] = me.owner ? await Promise.all([listInvites(), listMembers()]) : [[], []];
  const now = new Date();

  return (
    <>
      <dl className="mt-6 divide-y divide-sep overflow-hidden rounded-2xl bg-group text-[0.9375rem]">
        {(
          [
            ["Name", me.name],
            ["Email", me.email],
            ["Joined", fmt.format(me.createdAt)],
            ["Role", me.owner ? "Owner" : "Member"],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 px-4 py-3">
            <dt>{k}</dt>
            <dd className="min-w-0 truncate text-label-2">{v}</dd>
          </div>
        ))}
      </dl>

      <Section title="Password">
        <ChangePasswordForm />
      </Section>

      {me.owner && (
        <>
          <Section title="Your projects" hint="Practise defending the projects on your resume. Only you can see them.">
            <Link href="/admin" className="block rounded-xl bg-group px-4 py-3 text-[0.9375rem] font-medium text-tint hover:bg-group-2">
              Open your projects
            </Link>
          </Section>

          <Section title="Invite a friend" hint="Sign-up is invite-only. Each link works once, for 14 days.">
            <InviteForm />
            {invites.length > 0 && (
              <ul className="mt-4 divide-y divide-sep overflow-hidden rounded-2xl bg-group text-[0.9375rem]">
                {invites.map((i) => {
                  const state = i.usedAt ? "used" : i.expiresAt <= now ? "expired" : "open";
                  return (
                    <li key={i.code} className="flex items-center gap-3 px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{i.note || "Invite"}</span>
                        <span className="block text-[0.75rem] text-label-2">
                          {state === "used"
                            ? `Used by ${i.usedByName ?? "a deleted account"} · ${fmt.format(i.usedAt!)}`
                            : state === "expired"
                              ? `Expired ${fmt.format(i.expiresAt)}`
                              : `Open until ${fmt.format(i.expiresAt)}`}
                        </span>
                      </span>
                      {state === "open" && (
                        <form action={withdrawInvite}>
                          <input type="hidden" name="code" value={i.code} />
                          <button type="submit" className="text-[0.8125rem] font-medium text-bad">
                            Withdraw
                          </button>
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section
            title="People"
            hint="There's no email, so when someone forgets their password, make them a reset link and send it yourself."
          >
            <ul className="divide-y divide-sep overflow-hidden rounded-2xl bg-group text-[0.9375rem]">
              {members.map((m) => (
                <li key={m.id} className="px-4 py-3">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">
                      {m.name}
                      {m.role === "owner" && <span className="text-label-2"> · owner</span>}
                    </span>
                    <span className="shrink-0 text-[0.75rem] text-label-2">
                      {m.lastReview ? `Last review ${fmt.format(m.lastReview)}` : "No reviews yet"}
                    </span>
                  </p>
                  <p className="truncate text-[0.75rem] text-label-2">
                    {m.email} · joined {fmt.format(m.createdAt)}
                  </p>
                  {m.id !== me.id && <ResetLinkButton userId={m.id} name={m.name} />}
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}

      <Section title="Your data" hint="Everything ztarz keeps about you, as one JSON file.">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1">
          <a href="/account/export" download className="text-[0.9375rem] font-medium text-tint">
            Download my data
          </a>
          <Link href="/privacy" className="text-[0.9375rem] text-tint">
            Privacy note
          </Link>
        </div>
      </Section>

      <Section title="Sign out">
        <form action={signOut}>
          <button type="submit" className="w-full rounded-xl bg-group px-4 py-3 text-[0.9375rem] font-semibold text-bad">
            Sign out
          </button>
        </form>
      </Section>

      {me.owner ? (
        <p className="mt-8 px-1 text-[0.8125rem] text-label-2">
          The owner&apos;s account can&apos;t be deleted here. It holds the private cards and the invites.
        </p>
      ) : (
        <Section
          title="Delete account"
          hint="Deletes your progress, notes, exams and stars for good, then signs you out. There's no undo."
        >
          <DeleteAccountForm />
        </Section>
      )}
    </>
  );
}
