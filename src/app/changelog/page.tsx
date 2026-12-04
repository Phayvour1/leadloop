import type { Metadata } from "next";

import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Changelog" };

const ENTRIES: Array<{ date: string; title: string; items: string[] }> = [
  {
    date: "2026-12-04",
    title: "Accounts, private workspaces and an inbound URL",
    items: [
      "Sign up with email and password. Passwords are hashed with scrypt; sessions are signed, HTTP-only cookies.",
      "Every account gets its own workspace, stored as one Postgres row. Nothing is shared between workspaces.",
      "New workspaces start empty, with a three-step setup: scoring profile, inbound URL, first lead.",
      "Each workspace has a signed inbound URL that accepts JSON or plain form posts, with CORS for browser forms.",
      "Add leads by hand from the pipeline, and delete leads you don't need.",
      "The rules engine now reads price points from your own offer instead of fixed numbers.",
      "A sample workspace you can open in one click. Each visitor gets a private copy that is cleared after a week.",
      "New interface: a dense table view of the pipeline, a board view, and reworked lead, routing and insights screens.",
      "Docs, pricing and security pages.",
    ],
  },
  {
    date: "2026-12-03",
    title: "First build",
    items: [
      "Scoring against a weighted profile, with Claude when a key is configured and a rules engine otherwise.",
      "Reply drafts in three tones, with approval before anything is marked sent.",
      "A visual routing builder with branch, wait and action steps, and dry runs that store nothing.",
      "Pipeline board, lead timelines and an insights page.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="changelog" title="What changed, and when." />
        <div className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6">
          <ol className="max-w-[820px]">
            {ENTRIES.map((entry) => (
              <li key={entry.date} className="grid gap-3 border-t border-border py-10 first:border-0 first:pt-0 sm:grid-cols-[140px_minmax(0,1fr)]">
                <time dateTime={entry.date} className="num pt-1 text-[12.5px] text-subtle">
                  {entry.date}
                </time>
                <div>
                  <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{entry.title}</h2>
                  <ul className="mt-4 space-y-2 text-[14px] leading-relaxed text-muted">
                    {entry.items.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span className="mt-[9px] size-1 shrink-0 rounded-full bg-border-strong" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
