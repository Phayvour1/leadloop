# Leadloop: inbound lead qualification for agencies and studios

![Leadloop cover](screenshots/cover.png)

Leadloop scores every inbound lead against your own criteria, drafts the reply and routes it: book a call, nurture or archive. It's built for businesses that sell projects: agencies, studios and consultancies.

Live at **https://leadloop-one.vercel.app**. Create an account, or open the sample workspace from the sign-in page to look around with 40 leads already in it.

## What it does

- **Accounts and private workspaces.** Sign up with email and password. Each account gets its own workspace; leads, settings and routing never cross between them.
- **Inbound URL.** Every workspace has a signed endpoint, `POST /api/inbound/<key>`, that accepts JSON or a plain HTML form post (CORS enabled). Point a website form, Typeform, Zapier, n8n or Make at it.
- **Scoring.** Up to six weighted criteria, each scored 0 to 10 with a reason. Total = Σ(weight × score) ÷ (Σweight × 10) × 100. Hot and warm thresholds are yours to set (defaults 75 and 45).
  - The built-in **rules engine** reads stated and implied budgets against the prices in your offer, timelines, team size, industry and buying signals, and spots job applications and vendor pitches.
  - With `ANTHROPIC_API_KEY` set, **Claude** scores each criterion with structured output instead, and falls back to the rules engine if a call fails.
- **Replies.** A draft in your tone for every lead, with rewrite options and approval before it is marked sent.
- **Routing** (`/app/workflows`). A React Flow canvas with trigger, qualify, branch, wait and action steps, and test runs that store nothing.
- **Pipeline** (`/app`). A dense table with filters, a drag-and-drop board, manual lead entry and deletion.
- **Insights** (`/app/insights`). Weekly volume by tier, median first reply, funnel, score distribution and sources.
- **First run.** A new workspace starts empty with three setup steps: scoring profile, inbound URL, first lead.

### Preview

Outbound delivery isn't wired up yet. Approved replies, Slack alerts and CRM deals are written to the lead's timeline and labelled **Preview** in the UI, but nothing is sent to Gmail, Slack, HubSpot or Pipedrive.

## Architecture

```mermaid
flowchart LR
  F[Forms · Zapier · n8n] -->|POST /api/inbound/key| IN[Inbound route<br/>signed key · 16 KB cap · zod · rate limit]
  UI[App UI] -->|session cookie| API[App API<br/>401 without session]
  IN --> I[ingestLead]
  API --> I
  I --> E[Routing engine<br/>trigger → qualify → branch → actions]
  E --> Q{ANTHROPIC_API_KEY?}
  Q -->|yes| CL[Claude<br/>structured output]
  Q -->|no / error| H[Rules engine +<br/>template drafts]
  I --> R[(Workspace store<br/>Postgres jsonb row<br/>or local JSON file)]
  API --> R
```

- **Auth** (`src/lib/auth`). scrypt password hashes; a stateless session token (`base64url(payload).hmac`) in an HTTP-only, SameSite=Lax cookie, valid 7 days. `src/proxy.ts` guards `/app`. Sign-in, sign-up and the sample workspace go through rate-limited server actions.
- **Workspaces** (`src/lib/repo`). Each workspace is one JSON document: leads, settings and routing graph. In Postgres it's a `leadloop_workspaces` row written with a revision check (compare-and-swap with retries); locally it's `.data/workspaces/<id>.json`. Every API route resolves the workspace from the session, so a lead id from another workspace returns 404.
- **Sample workspace.** Each visitor who opens it gets a private, freshly seeded copy (`sample-<id>`). Sample rows untouched for 8 days are pruned.
- **Inbound key.** `llk_<base64url(workspace)>.<hmac>`, derived from the signing secret, so it can't be guessed or pointed at another workspace.
- **AI layer** (`src/lib/ai`). `claude.ts` uses `client.beta.messages.parse` with Zod schemas. Weights always come from the profile, never the model. Submissions are passed as untrusted data.

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, Neon serverless Postgres, Anthropic SDK, Zod 4, React Flow, dnd-kit, Recharts, Radix primitives, sonner. Fonts: Hanken Grotesk and Fragment Mono.

## Run locally

```bash
pnpm install
cp .env.example .env.local      # all variables are optional locally
pnpm dev                        # http://localhost:3000
```

Without `DATABASE_URL`, users and workspaces are stored as JSON files under `.data/`.

Checks:

```bash
pnpm lint && pnpm typecheck && pnpm build
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | In production | Postgres connection string (Neon). Tables are created on first use. Without it, data goes to local JSON files. |
| `AUTH_SECRET` | No | Signs session cookies and inbound keys. If unset, a key is derived from `DATABASE_URL`; set it if you want to rotate sessions independently. |
| `ANTHROPIC_API_KEY` | No | Turns on Claude scoring and drafting. Without it, the rules engine and templates are used. |
| `LEADLOOP_DATA_DIR` | No | Where the local JSON store lives. Defaults to `./.data`, or `/tmp/leadloop` on Vercel. |

## Inbound example

Copy the URL from **Settings → Inbound URL**, then:

```bash
curl -X POST "https://leadloop-one.vercel.app/api/inbound/<key>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dana Whitfield",
    "email": "dana@brightpath.example",
    "company": "Brightpath",
    "source": "website_form",
    "message": "Series A B2B SaaS, about 40 people. Need a new marketing site in Next.js within 6 weeks. Budget around $25k."
  }'
```

The response is `201` with the decision already made:

```json
{ "id": "lead_…", "stage": "qualified", "score": 86, "tier": "hot", "reason": "…", "nextAction": { "type": "book_call", "label": "Send booking link and alert the team" }, "engine": "heuristic", "steps": [ … ] }
```

Errors: `400` bad body, `404` unknown key, `413` over 16 KB, `422` validation (with details), `429` rate limited (with `Retry-After`). Common aliases are mapped automatically (`full_name`, `first_name` + `last_name`, `work_email`, `company_name`, `project_details` and more); unknown fields are kept under `extra`. Full reference at `/docs`.

## Project layout

```
src/app/                 marketing pages, auth pages, app screens, API route handlers
src/components/          ui primitives, landing sections, app screens
src/lib/auth/            passwords, session token, inbound key, user store
src/lib/repo/            workspace store (Postgres / file) and repository
src/lib/ai/              Claude client, rules engine, reply templates
src/lib/workflow/        routing graph types, default routing, engine
```

People and companies in the sample workspace are fictional.
