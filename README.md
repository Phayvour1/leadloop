# Leadloop: AI lead qualification and follow-up automation

![Leadloop cover](screenshots/cover.png)

Leadloop is an AI agent for inbound leads. When a lead arrives from a website form, inbox, Typeform, CSV, Zapier or n8n, Leadloop:

1. enriches it,
2. scores it against your ideal customer profile (ICP), with a reason a human can read,
3. drafts a personal reply in your tone of voice,
4. routes it through a visual workflow: book a call, nurture, or archive.

> **Demo product.** The workspace belongs to "Northwind Studio", a fictional web-design agency. Every lead, company, person and metric is made up.

## Features

- **Pipeline board** (`/app`). A kanban board you can drag cards across (New → Qualified → Contacted → Meeting booked → Won / Lost).
  - Each card shows the AI score ring, tier chip, source and the AI's one-line reason.
  - Search, tier and source filters.
  - Stage changes are optimistic and persist through the API.
- **Lead detail** (`/app/leads/[id]`):
  - the raw submission (form view or JSON)
  - AI enrichment
  - a weighted score breakdown, one row per ICP criterion
  - the automation timeline
  - an AI-drafted reply editor with **Regenerate / Make shorter / More formal / Approve & send** (sending is simulated)
- **Workflow builder** (`/app/workflows`). A React Flow canvas with Trigger, AI qualify, Branch-by-score, Delay and Action nodes.
  - Edit any node in the inspector, add and delete steps, connect edges, then save.
  - **Test run** sends a sample hot, warm or cold lead through the real server-side engine. The canvas then animates node by node and logs each step.
- **Settings** (`/app/settings`):
  - ICP editor with weighted criteria and hot/warm thresholds
  - tone-of-voice presets, signature and booking link
  - integration toggles (stubs)
  - webhook URL with a copy button
  - reset demo data
- **Insights** (`/app/insights`). Speed-to-lead trend, conversion funnel, score distribution by tier, and leads by source.
- **Simulate incoming lead**. A button that generates a realistic lead, runs the full workflow and shows the result in a toast.
- **Landing page** (`/`). Animated hero, how it works, features, integrations, stats, developer snippet, and light/dark mode. Responsive.

## Architecture

```mermaid
flowchart LR
  subgraph Sources
    F[Website form] & G[Gmail] & T[Typeform] & Z[Zapier / n8n] & C[CSV]
  end
  Sources -->|POST /api/leads| W[Webhook route<br/>size cap · rate limit · zod]
  UI[Next.js App Router UI<br/>pipeline · detail · builder · insights] -->|fetch| API[Route handlers]
  W --> I[ingestLead]
  API --> I
  I --> E[Workflow engine<br/>trigger → qualify → branch → actions]
  E --> Q{ANTHROPIC_API_KEY?}
  Q -->|yes| CL[Claude claude-opus-5-5<br/>structured output · zod schemas]
  Q -->|no / error| H[Heuristic scorer +<br/>template drafts]
  E --> A[Simulated actions<br/>Slack · email · CRM · sequence · archive]
  E --> R[(Repository interface<br/>JSON store)]
  API --> R
```

- **Repository pattern.** `src/lib/repo/repository.ts` defines `LeadRepository`, `SettingsRepository` and `WorkflowRepository`. The demo uses an atomic-write JSON file store. To move to Postgres, Prisma or Drizzle you add one new class.
- **AI layer** (`src/lib/ai`).
  - `claude.ts` calls `client.beta.messages.parse` with Zod-backed structured output, for both scoring and drafting.
  - Score weights always come from the ICP, never from the model, so totals are deterministic.
  - Submissions are marked as untrusted data in the prompt, and refusals are handled.
  - If the key is missing or any API error occurs, the call falls back to the deterministic heuristic scorer and template drafts, so the product never breaks.
- **Workflow engine** (`src/lib/workflow/engine.ts`).
  - It walks the saved graph and picks a branch edge by tier.
  - Delays don't block: later steps are marked *scheduled* (in production these would go to a queue such as Inngest, QStash or BullMQ).
  - Disconnected integrations are skipped, and review-mode emails are held for approval.
- **Hardening.** The webhook enforces a 16 KB body cap, zod validation (422 with details), per-IP rate limits (429 + `Retry-After`) and an optional shared-secret header. The AI endpoints have their own stricter rate-limit bucket.

## Stack

- **App:** Next.js 16 (App Router, Cache Components / PPR), React 19, TypeScript (strict), Tailwind CSS v4.
- **AI and validation:** Anthropic TypeScript SDK (Claude `claude-opus-5-5`, structured outputs), Zod 4.
- **UI libraries:** React Flow (`@xyflow/react`), dnd-kit, Recharts, Framer Motion, Radix primitives, lucide icons, sonner, next-themes.
- **Tooling:** Playwright for the end-to-end smoke test and the screenshots.

## Run locally

```bash
pnpm install
cp .env.example .env.local      # optional: add ANTHROPIC_API_KEY for live AI
pnpm dev                        # http://localhost:3000
```

Production build and checks:

```bash
pnpm lint && pnpm typecheck && pnpm build
pnpm start                                         # serves on :3000
BASE_URL=http://localhost:3000 pnpm smoke          # Playwright click-through of every page (16 checks)
BASE_URL=http://localhost:3000 pnpm screenshots    # regenerates /screenshots (+ cover.png)
```

The first run seeds 40 fictional leads into `.data/leadloop.json`. To restore the seed, use **Settings → Reset demo data** or `POST /api/reset`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | No | Turns on live Claude scoring and drafting. When it is unset, the app runs in **demo mode** (badge in the header) with the heuristic engine. |
| `LEADLOOP_WEBHOOK_SECRET` | No | If set, `POST /api/leads` requires the header `x-leadloop-secret`. |
| `LEADLOOP_DATA_DIR` | No | Location of the JSON store. Defaults to `./.data`, or `/tmp/leadloop` on Vercel. |

## Deploy to Vercel

1. Push the repo to GitHub and import it at vercel.com/new. The framework preset is detected automatically.
2. Optionally add `ANTHROPIC_API_KEY` and `LEADLOOP_WEBHOOK_SECRET` under Project → Settings → Environment Variables.
3. Deploy. The webhook URL is `https://<your-app>.vercel.app/api/leads`, and **Settings** shows it with a copy button.
4. Note that serverless file storage under `/tmp` is ephemeral, so the demo reseeds itself on a cold start. For real use, implement the repository interface against Postgres (Neon, Supabase) or Vercel KV.

## Webhook example

```bash
curl -X POST http://localhost:3000/api/leads \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dana Whitfield",
    "email": "dana@brightpath.example",
    "company": "Brightpath",
    "source": "website_form",
    "message": "Series A B2B SaaS, ~40 people. Need a new marketing site in Next.js within 6 weeks. Budget around $25k."
  }'
```

The response is `201`, for example:

```json
{ "id": "lead_…", "stage": "qualified", "score": 86, "tier": "hot", "reason": "$25k stated budget, 6-week timeline, B2B SaaS — strong budget fit.", "engine": "heuristic", "steps": [ … ] }
```

Common aliases from Typeform, Zapier and n8n are mapped automatically: `full_name`, `first_name` + `last_name`, `work_email`, `company_name`, `project_details` and others. Unknown fields are kept under `extra`.

## Project layout

```
src/app/                 pages + API route handlers
src/components/          ui primitives, marketing sections, app screens
src/lib/ai/              Claude client, heuristic scorer, draft templates
src/lib/workflow/        graph types, default workflow, engine
src/lib/repo/            repository interfaces + JSON store
scripts/                 smoke.mjs, screenshots.mjs, cover/
screenshots/             1440×900 + 390×844 PNGs, cover.png
```
