import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-art";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { BACK, FORWARD } from "@/components/page-transition";
import { ListSkeleton } from "@/components/skeletons";
import { getOwner } from "@/lib/session";
import { listProjects } from "@/server/projects";

export const metadata: Metadata = { title: "Your projects" };

export default function AdminPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={8} className="mt-11" />}>
      <Admin />
    </Suspense>
  );
}

async function Admin() {
  const me = await getOwner();
  const projects = await listProjects(me.id);
  return (
    <div>
      <Link href="/account" transitionTypes={BACK} className="-ml-1.5 inline-flex items-center gap-0.5 text-[0.9375rem] text-tint hover:opacity-80">
        <ChevronLeftIcon className="size-5" />
        Account
      </Link>
      <h1 className="mt-2 text-[2.125rem] leading-tight font-bold tracking-[-0.02em]">Your projects</h1>
      <p className="mt-1 max-w-[60ch] text-[0.9375rem] text-label-2">
        Practise defending what&apos;s on your resume. The projects you&apos;re shakiest on come first. Only you can see this.
      </p>
      {projects.length === 0 ? (
        <EmptyState art="notebook" title="No projects yet" className="mt-6">
          Project cards live in content/private/projects. On the server, deploy/push-private.sh copies them over.
        </EmptyState>
      ) : (
        <>
          <Link
            href="/admin/rehearse"
            transitionTypes={FORWARD}
            className="mt-6 block rounded-xl bg-tint px-4 py-2.5 text-center text-[0.9375rem] font-semibold text-tint-ink"
          >
            Rehearse a mix of projects
          </Link>
          <ul className="mt-6 overflow-hidden rounded-2xl bg-group">
            {projects.map((p) => (
              <li key={p.slug} className="group/row">
                <Link href={`/admin/projects/${p.slug}`} transitionTypes={FORWARD} className="flex items-center pl-4 transition-colors hover:bg-group-2">
                  <span className="flex min-w-0 flex-1 items-center gap-3 border-b border-sep py-3 pr-3 group-last/row:border-b-0">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9375rem]">{p.name}</span>
                      <span className="mt-0.5 block text-[0.8125rem] text-label-2 tabular-nums">
                        {p.solid} of {p.cards.length} solid
                        {p.due > 0 && ` · ${p.due} due`}
                        {p.shakyClaims > 0 && ` · ${p.shakyClaims} resume ${p.shakyClaims === 1 ? "claim" : "claims"} to reword`}
                      </span>
                    </span>
                    <ChevronRightIcon className="size-4 shrink-0 text-label-2" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
