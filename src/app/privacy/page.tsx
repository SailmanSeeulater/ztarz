import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy" };

/** Plain words on what's kept and why. Static: no account needed to read it. */
export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-[62ch] text-[0.9375rem] leading-relaxed">
      <h1 className="text-[2.125rem] leading-tight font-bold tracking-[-0.02em]">Privacy</h1>
      <p className="mt-2 text-label-2">ztarz is a small, invite-only site run by one person for friends. No ads, no tracking.</p>

      <h2 className="mt-8 text-[1.0625rem] font-semibold">What&apos;s kept</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>Your name, email address and a hash of your password (never the password itself).</li>
        <li>Your study history: which cards you reviewed, how you rated them, how long you took, and each card&apos;s schedule.</li>
        <li>What you make here: notes, exam results, lab attempts, starred cards and your settings.</li>
        <li>
          While you&apos;re signed in, your session, with the IP address and browser it came from, so a stolen session can be spotted.
        </li>
      </ul>
      <p className="mt-3">
        Your theme, text size and similar display settings stay in your browser, not on the server.
      </p>

      <h2 className="mt-8 text-[1.0625rem] font-semibold">What isn&apos;t</h2>
      <p className="mt-2">
        No analytics, no advertising, no third-party scripts, and nothing is sold or shared. The only cookie is the one that keeps you
        signed in.
      </p>

      <h2 className="mt-8 text-[1.0625rem] font-semibold">Who can see it</h2>
      <p className="mt-2">
        Only you see your progress and notes in the app. The site&apos;s owner runs the server, so they can technically read the
        database, and from the account page they see each person&apos;s name, email, join date and when they last reviewed. They
        don&apos;t browse anyone&apos;s notes.
      </p>

      <h2 className="mt-8 text-[1.0625rem] font-semibold">Where it lives</h2>
      <p className="mt-2">
        On one server in the cloud, behind HTTPS, with a nightly backup kept for 14 days. Backups of a deleted account age out within
        those 14 days.
      </p>

      <h2 className="mt-8 text-[1.0625rem] font-semibold">Your choices</h2>
      <p className="mt-2">
        From your{" "}
        <Link href="/account" className="text-tint">
          account page
        </Link>{" "}
        you can download everything as a JSON file, change your password, or delete your account and all of its data at once.
      </p>
    </article>
  );
}
