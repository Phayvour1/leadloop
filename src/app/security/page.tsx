import type { Metadata } from "next";

import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Security" };

const SECTIONS: Array<{ title: string; items: string[] }> = [
  {
    title: "Accounts",
    items: [
      "Passwords are hashed with scrypt and a random 16-byte salt per user, and compared in constant time. They are never stored or logged in plain text.",
      "A session is a signed token in an HTTP-only, SameSite=Lax cookie, marked Secure in production. It expires after 7 days. A token that has been altered fails its HMAC check and is rejected.",
      "Sign-in and sign-up are limited to 10 attempts per 10 minutes per IP address.",
    ],
  },
  {
    title: "Workspace isolation",
    items: [
      "Every request resolves the workspace from the session, never from the URL or the body. Every data endpoint answers 401 without a valid session.",
      "Asking for a lead that belongs to another workspace returns 404, for reads, updates and deletes alike.",
      "Each workspace is one Postgres row, written with a revision check so two requests can't overwrite each other.",
      "Sample workspaces are private to the visitor who opened them and are deleted after 8 days without use.",
    ],
  },
  {
    title: "Inbound URL",
    items: [
      "The inbound key is the workspace id plus an HMAC signature. It can't be guessed, and changing the id breaks the signature.",
      "Bodies over 16 KB are refused. Every field is validated and length-capped before anything is stored.",
      "Inbound posts are limited to 20 per 10 minutes per IP address for each workspace.",
    ],
  },
  {
    title: "AI",
    items: [
      "When Claude is enabled, a submission is passed to it as untrusted data, wrapped and labelled, and the model is told not to follow instructions inside it.",
      "Model output must match a strict schema; anything else falls back to the rules engine.",
      "Without an Anthropic key, no lead data leaves the deployment for scoring or drafting.",
    ],
  },
];

const NOT_YET = [
  "Single sign-on and two-factor authentication.",
  "An audit log of who changed what.",
  "Password reset by email.",
  "Rate limits are kept in memory on each server instance, so they are approximate across instances.",
];

export default function SecurityPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="security" title="How your leads are kept apart and safe.">
          Plain statements about what the code does today, and a list of what it doesn&apos;t do yet.
        </PageIntro>
        <div className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6">
          <div className="grid max-w-[980px] gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
            {SECTIONS.map((section) => (
              <section key={section.title} className="bg-background p-6">
                <h2 className="text-[15px] font-semibold">{section.title}</h2>
                <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-muted">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <section className="mt-12 max-w-[980px]">
            <h2 className="text-[15px] font-semibold">Not built yet</h2>
            <ul className="mt-3 space-y-2 text-[13.5px] text-muted">
              {NOT_YET.map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="num text-subtle">·</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
