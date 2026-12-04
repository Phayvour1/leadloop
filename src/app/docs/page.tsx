import type { Metadata } from "next";
import Link from "next/link";

import { CodeBlock } from "@/components/site/code-block";
import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { PreviewTag } from "@/components/ui/badge";
import { AI_LIMIT } from "@/lib/rate-limit";
import { MAX_LEADS } from "@/lib/repo/workspace-repository";
import { MAX_BODY_BYTES } from "@/lib/validation";

export const metadata: Metadata = { title: "Docs" };

const NAV = [
  ["quick-start", "Quick start"],
  ["inbound", "Inbound URL"],
  ["fields", "Fields"],
  ["responses", "Responses"],
  ["scoring", "Scoring"],
  ["routing", "Routing"],
  ["limits", "Limits"],
  ["app-api", "App API"],
];

const FIELDS: Array<[string, string, string]> = [
  ["name", "required", "full_name, fullname, your_name, or first_name + last_name"],
  ["email", "required", "email_address, work_email"],
  ["message", "required", "details, project_details, enquiry, inquiry, comments, body"],
  ["company", "optional", "company_name, organization, organisation"],
  ["website", "optional", "url, company_website"],
  ["role", "optional", "job_title, title"],
  ["budget", "optional", "project_budget, budget_range"],
  ["timeline", "optional", "start_date, when"],
  ["phone", "optional", "phone_number"],
  ["source", "optional", "website_form, email, csv_import, typeform, zapier, n8n, webhook (default)"],
];

const ERRORS: Array<[string, string]> = [
  ["400", "The body isn't valid JSON or a URL-encoded form."],
  ["404", "The key in the URL isn't a valid inbound key."],
  ["413", `The body is larger than ${MAX_BODY_BYTES / 1024} KB.`],
  ["422", "A required field is missing or malformed. details lists each problem by path."],
  ["429", "Too many posts from one address. Retry-After says when to try again."],
];

const ENDPOINTS: Array<[string, string, string]> = [
  ["GET", "/api/leads", "List leads, newest first"],
  ["POST", "/api/leads", "Add a lead by hand; runs routing"],
  ["GET", "/api/leads/:id", "One lead with its score, reply and timeline"],
  ["PATCH", "/api/leads/:id", "Move to a stage: { stage }"],
  ["DELETE", "/api/leads/:id", "Delete a lead and its history"],
  ["POST", "/api/leads/:id/draft", "Write or rewrite the reply: { variant }"],
  ["POST", "/api/leads/:id/send", "Approve the reply: { subject, body }"],
  ["GET / PUT", "/api/settings", "Scoring profile, tone, integrations"],
  ["GET / PUT", "/api/workflows", "The routing graph"],
  ["POST", "/api/workflows/test-run", "Dry-run a graph; stores nothing"],
];

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-16 border-t border-border pt-10 text-[20px] font-semibold tracking-[-0.025em] first:border-0 first:pt-0">
      {children}
    </h2>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-[14px] leading-relaxed text-muted">{children}</p>;
}

function C({ children }: { children: React.ReactNode }) {
  return <code className="num rounded-sm border border-border bg-surface-2 px-1 py-px text-[12px] text-foreground">{children}</code>;
}

export default function DocsPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="docs" title="Send leads in, get decisions out.">
          Everything a developer or ops person needs to connect forms to Leadloop and understand what it does with them.
        </PageIntro>
        <div className="mx-auto grid max-w-[1160px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[180px_minmax(0,1fr)]">
          <nav className="hidden lg:block" aria-label="On this page">
            <ul className="sticky top-20 space-y-1.5 text-[13px] text-subtle">
              {NAV.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="hover:text-foreground">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="min-w-0 max-w-[760px] space-y-10">
            <section>
              <H2 id="quick-start">Quick start</H2>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-muted">
                <li>
                  <Link href="/signup" className="text-accent-ink hover:underline">Create a workspace</Link>. It starts empty, with a scoring profile in your company&apos;s name.
                </li>
                <li>In Settings, describe what you sell, your entry price, and adjust the five criteria and their weights.</li>
                <li>Copy your inbound URL from Settings and point a form, Zap or n8n workflow at it.</li>
                <li>Watch leads arrive in the pipeline, scored, with a reply waiting and the next step taken.</li>
              </ol>
            </section>

            <section>
              <H2 id="inbound">Inbound URL</H2>
              <P>
                Each workspace has one public endpoint. The key in the path is signed by the server and decides which workspace the lead lands in; there is
                no other header or token. Treat the URL like a password.
              </P>
              <CodeBlock className="mt-4" title="endpoint">{`POST https://leadloop-one.vercel.app/api/inbound/<key>
content-type: application/json            # or application/x-www-form-urlencoded`}</CodeBlock>
              <P>
                Browser forms can post to it directly: the endpoint answers CORS preflight requests from any origin. A plain HTML form works too:
              </P>
              <CodeBlock className="mt-4" title="html">{`<form method="post" action="https://leadloop-one.vercel.app/api/inbound/<key>">
  <input name="full_name" required>
  <input name="work_email" type="email" required>
  <textarea name="project_details" required></textarea>
  <button>Send</button>
</form>`}</CodeBlock>
            </section>

            <section>
              <H2 id="fields">Fields</H2>
              <P>Keys are matched case-insensitively, with spaces and dashes treated as underscores. Unknown string fields are kept under <C>extra</C> (up to 20) so nothing a form sends is lost.</P>
              <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[560px] text-[13px]">
                  <thead>
                    <tr className="border-b border-border bg-surface text-left text-[11.5px] text-subtle">
                      <th className="px-3.5 py-2 font-medium">Field</th>
                      <th className="px-3.5 py-2 font-medium" />
                      <th className="px-3.5 py-2 font-medium">Also accepted as</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FIELDS.map(([field, req, aliases]) => (
                      <tr key={field} className="border-b border-border/70 last:border-0">
                        <td className="num px-3.5 py-2">{field}</td>
                        <td className={req === "required" ? "px-3.5 py-2 text-[12px] text-warm" : "px-3.5 py-2 text-[12px] text-subtle"}>{req}</td>
                        <td className="num px-3.5 py-2 text-[12px] text-muted">{aliases}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <H2 id="responses">Responses</H2>
              <P>
                A valid lead is stored, scored and routed before the response is sent, so the reply already carries the decision. Automation tools can branch
                on <C>tier</C>.
              </P>
              <CodeBlock className="mt-4" title="201 Created">{`{
  "id": "lead_m8k2x1p0q",
  "stage": "qualified",
  "score": 91,
  "tier": "hot",
  "reason": "$20k stated budget, 8-week timeline, B2B SaaS. Strong budget fit.",
  "nextAction": { "type": "book_call", "label": "Send booking link and alert the team" },
  "engine": "heuristic",
  "steps": [{ "label": "Route by score", "status": "done", "message": "Score 91 → hot path (hot ≥ 75, warm ≥ 45)" }, …]
}`}</CodeBlock>
              <div className="mt-4 overflow-hidden rounded-lg border border-border">
                {ERRORS.map(([code, text]) => (
                  <div key={code} className="flex gap-4 border-b border-border/70 px-3.5 py-2 text-[13px] last:border-0">
                    <span className="num w-10 shrink-0 text-hot">{code}</span>
                    <span className="text-muted">{text}</span>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <H2 id="scoring">Scoring</H2>
              <P>
                Your profile has up to six criteria, each with a weight. Every lead gets a 0 to 10 score per criterion and a one-line reason. The total is{" "}
                <C>Σ(weight × score) ÷ (Σweight × 10) × 100</C>, rounded. Leads at or above the hot threshold are hot, at or above warm are warm, and the rest
                are cold. Defaults: hot 75, warm 45.
              </P>
              <P>
                Two engines can do the judging. The built-in rules engine reads stated and implied budgets (against the prices in your offer), timelines, team
                size, industry and buying signals, and spots job applications and vendor pitches. It is tuned for businesses that sell projects: agencies,
                studios, consultancies. When the deployment has an Anthropic key, Claude scores each criterion instead, with structured output, and the
                submission is passed to it as untrusted data. If a Claude call fails, that lead falls back to the rules engine. Each lead records which engine
                scored it.
              </P>
            </section>

            <section>
              <H2 id="routing">Routing</H2>
              <P>
                The routing graph runs once per lead, right after it is stored. Steps: <C>trigger</C>, <C>qualify</C>, <C>branch</C> (by tier),{" "}
                <C>wait</C> and <C>action</C>. A wait doesn&apos;t block: the steps after it are recorded as scheduled for that later time.
              </P>
              <div className="mt-4 overflow-hidden rounded-lg border border-border text-[13px]">
                {[
                  ["send_email", "Drafts the reply. In review mode it waits for approval; in auto mode it is marked sent.", true],
                  ["book_call", "Adds your booking link to the timeline.", false],
                  ["add_to_sequence", "Records the nurture sequence the lead joined.", false],
                  ["archive", "Moves the lead to Lost and marks it archived.", false],
                  ["slack_alert", "Logs an alert for the channel you name.", true],
                  ["create_crm_deal", "Logs a deal for HubSpot or Pipedrive.", true],
                ].map(([action, text, preview]) => (
                  <div key={action as string} className="flex items-start gap-4 border-b border-border/70 px-3.5 py-2 last:border-0">
                    <span className="num w-36 shrink-0">{action as string}</span>
                    <span className="flex-1 text-muted">{text as string}</span>
                    {preview && <PreviewTag className="shrink-0" />}
                  </div>
                ))}
              </div>
              <P>Preview actions are written to the lead&apos;s timeline but nothing is delivered to Gmail, Slack or the CRM yet.</P>
            </section>

            <section>
              <H2 id="limits">Limits</H2>
              <ul className="mt-3 space-y-1.5 text-[14px] text-muted">
                <li>Request body: {MAX_BODY_BYTES / 1024} KB. Message: 4,000 characters.</li>
                <li>
                  Inbound posts, test leads, reply rewrites and test runs: {AI_LIMIT.limit} per {AI_LIMIT.windowMs / 60_000} minutes per IP address, per
                  endpoint.
                </li>
                <li>Sign-in and sign-up: 10 attempts per 10 minutes per IP address.</li>
                <li>Pipeline size: the newest {MAX_LEADS} leads are kept per workspace.</li>
                <li>Sessions last 7 days.</li>
              </ul>
            </section>

            <section>
              <H2 id="app-api">App API</H2>
              <P>
                The app itself talks to these JSON endpoints. They use the session cookie set at sign-in and answer <C>401</C> without one. Leads that belong
                to another workspace return <C>404</C>.
              </P>
              <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[560px] text-[13px]">
                  <tbody>
                    {ENDPOINTS.map(([method, path, text]) => (
                      <tr key={method + path} className="border-b border-border/70 last:border-0">
                        <td className="num w-24 px-3.5 py-2 text-[11.5px] text-accent-ink">{method}</td>
                        <td className="num px-3.5 py-2">{path}</td>
                        <td className="px-3.5 py-2 text-muted">{text}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
