import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { BACK, FORWARD } from "@/components/page-transition";
import { BlocksSkeleton } from "@/components/skeletons";
import type { Card } from "@/lib/content/schema";
import { isClaimsCard, type Claim } from "@/lib/projects";
import { getOwner } from "@/lib/session";
import { listProjects } from "@/server/projects";

export const metadata: Metadata = { title: "Project" };

type Props = PageProps<"/admin/projects/[slug]">;

export default function ProjectPage({ params }: Props) {
  return (
    <Suspense fallback={<BlocksSkeleton className="mt-11" />}>
      <Project params={params} />
    </Suspense>
  );
}

// Card HTML is rendered at build time from your own Markdown, so it's trusted. The content enhancer can
// underline glossary terms in it before this streamed part hydrates, which is fine to leave as it is.
const Html = ({ html, className = "" }: { html: string; className?: string }) => (
  <div className={`card-md ${className}`} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
);

async function Project({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const me = await getOwner();
  const project = (await listProjects(me.id)).find((p) => p.slug === slug);
  if (!project) notFound();
  // The pitch is the first question; the claims have their own list.
  const [pitch, ...questions] = project.cards.filter((c) => !isClaimsCard(c));

  return (
    <div>
      <Link href="/admin" transitionTypes={BACK} className="-ml-1.5 inline-flex items-center gap-0.5 text-[0.9375rem] text-tint hover:opacity-80">
        <ChevronLeftIcon className="size-5" />
        Your projects
      </Link>
      <h1 className="mt-2 text-[2.125rem] leading-tight font-bold tracking-[-0.02em]">{project.name}</h1>
      <p className="mt-1 text-[0.9375rem] text-label-2 tabular-nums">
        {project.solid} of {project.cards.length} solid
        {project.due > 0 && ` · ${project.due} due`}
      </p>
      <Link
        href={`/admin/rehearse?p=${slug}`}
        transitionTypes={FORWARD}
        className="mt-5 block rounded-xl bg-tint px-4 py-2.5 text-center text-[0.9375rem] font-semibold text-tint-ink"
      >
        Rehearse this project
      </Link>

      {pitch && <Questions title="Start here" cards={[pitch]} />}
      {project.claims.length > 0 && <Claims claims={project.claims} />}
      {questions.length > 0 && <Questions title="Questions you'd get" cards={questions} />}
    </div>
  );
}

function Claims({ claims }: { claims: Claim[] }) {
  return (
    <section className="mt-9">
      <h2 className="px-1 text-[1.25rem] font-bold tracking-[-0.01em]">What your resume claims</h2>
      <ul className="mt-3 divide-y divide-sep overflow-hidden rounded-2xl bg-group">
        {claims.map((c, i) => (
          <li key={i} className="px-4 py-3.5 text-[0.9375rem]">
            <p className={`text-[0.8125rem] font-semibold ${c.holds ? "text-good" : "text-bad"}`}>{c.verdict}</p>
            <Html html={c.claim} className="mt-0.5" />
            <p className="mt-2.5 text-[0.75rem] font-medium text-label-2">Say it like this</p>
            <Html html={c.say} />
            <p className="mt-2.5 text-[0.75rem] font-medium text-label-2">Proof</p>
            <Html html={c.proof} className="text-[0.8125rem] wrap-anywhere text-label-2" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Each question opens to its answer, so you can try it before you look. */
function Questions({ title, cards }: { title: string; cards: Card[] }) {
  return (
    <section className="mt-9">
      <h2 className="px-1 text-[1.25rem] font-bold tracking-[-0.01em]">{title}</h2>
      <div className="mt-3 divide-y divide-sep overflow-hidden rounded-2xl bg-group">
        {cards.map((c) => {
          const prompt = c.sections.find((s) => s.key === "prompt");
          return (
            <details key={c.id} className="group/q">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 text-[0.9375rem] hover:bg-group-2 [&::-webkit-details-marker]:hidden">
                {prompt && <Html html={prompt.html} className="min-w-0 flex-1" />}
                <ChevronRightIcon className="size-4 shrink-0 text-label-2 transition-transform group-open/q:rotate-90" />
              </summary>
              <div className="space-y-4 px-4 pt-1 pb-5 text-[0.9375rem]">
                {c.sections
                  .filter((s) => s !== prompt)
                  .map((s) => (
                    <div key={s.key}>
                      <h3 className="text-[0.8125rem] font-medium text-label-2">{s.heading}</h3>
                      <Html html={s.html} className="mt-1 wrap-anywhere" />
                    </div>
                  ))}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
