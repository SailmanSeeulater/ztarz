import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeftIcon } from "@/components/icons";
import { BACK } from "@/components/page-transition";
import { PassSkeleton } from "@/components/skeletons";
import { TodaySession } from "@/components/today-session";
import { getOwner } from "@/lib/session";
import { getRehearsal } from "@/server/projects";
import { TRPCReactProvider } from "@/trpc/client";

export const metadata: Metadata = { title: "Rehearse" };

type Props = PageProps<"/admin/rehearse">;

export default function RehearsePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PassSkeleton className="mt-11" choices={0} />}>
      <Rehearse searchParams={searchParams} />
    </Suspense>
  );
}

async function Rehearse({ searchParams }: Pick<Props, "searchParams">) {
  const { p } = await searchParams;
  const me = await getOwner();
  const slug = typeof p === "string" ? p : null;
  const { items, seed, name } = await getRehearsal(me.id, slug);
  if (items.length === 0) notFound();

  const back = slug ? { href: `/admin/projects/${slug}`, label: name! } : { href: "/admin", label: "Your projects" };
  return (
    <div>
      <Link href={back.href} transitionTypes={BACK} className="-ml-1.5 inline-flex items-center gap-0.5 text-[0.9375rem] text-tint hover:opacity-80">
        <ChevronLeftIcon className="size-5" />
        {back.label}
      </Link>
      <h1 className="mt-2 text-[2.125rem] leading-tight font-bold tracking-[-0.02em]">Rehearse</h1>
      <p className="mt-1 max-w-[60ch] text-[0.9375rem] text-label-2">
        Answer out loud, as you would in the room, then turn the card over and rate yourself. Aim for under two minutes.
      </p>
      <div className="mt-6">
        <TRPCReactProvider>
          <TodaySession
            key={seed}
            items={items}
            seed={seed}
            rehearsal={{ again: slug ? `/admin/rehearse?p=${slug}` : "/admin/rehearse", back }}
          />
        </TRPCReactProvider>
      </div>
    </div>
  );
}
