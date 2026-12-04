# Leadloop: inbound lead qualification for agencies and studios

**Upwork portfolio title:** Leadloop: AI Lead Scoring, Reply Drafts & Routing (Next.js + Claude)
**Role:** Sole engineer: product, design, frontend, backend, database, deployment
**Link:** https://leadloop-one.vercel.app (use "Open the sample workspace" on the sign-in page; no account needed)
**Cover:** `screenshots/cover.png`. **Extra images:** `screenshots/lead-detail.png`, `screenshots/workflow-test-run.png`, `screenshots/insights.png`, `screenshots/pipeline-mobile.png`

## Upwork description (paste as is, 547 characters; the limit is 600)

Agencies lose good leads by replying to every enquiry in the order it arrived. Leadloop scores each inbound lead against the business's own weighted criteria, writes a one-line reason for every score, drafts the reply and routes the lead: book a call, nurture or archive.

Built solo: accounts and private workspaces, a signed inbound URL for website forms, Zapier and n8n, a visual routing canvas, and insights. Scoring uses Claude with structured output, or a built-in rules engine.

Live with a sample workspace you can open without signing up.

**Skills to tag (5):** AI Agent Development · Next.js · TypeScript · PostgreSQL · API Integration

## The problem

Studios and agencies get enquiries from website forms, Typeform, email and Zapier. Most of them aren't a fit: budgets too small, job applications, vendor pitches. The good ones wait in the same queue, and a reply that comes the next day often loses the deal.

## What I built

- **Scoring you can check.** Up to six weighted criteria (budget, intent, company fit, timeline, industry). Each lead gets a 0 to 10 score per criterion with a written reason, and the total is plain arithmetic. Hot and warm thresholds are set by the business.
- **Two scoring engines.** Claude scores with structured output when an API key is set. A built-in rules engine reads stated budgets against the business's own prices, plus timelines, team size and buying signals, and catches job applications and vendor pitches.
- **Reply drafts** in the business's tone, with rewrite options and an approval step.
- **Routing canvas** (React Flow): trigger, qualify, branch by tier, wait and action steps, plus test runs that store nothing.
- **Inbound URL:** a signed endpoint per workspace that accepts JSON or a plain HTML form post. The response already contains the score and tier, so a Zap can branch on it.
- **Real accounts:** scrypt-hashed passwords, signed HTTP-only sessions, and private workspaces in Postgres. Every API checks the session; leads from another workspace return 404.
- **Pipeline, lead view and insights:** a dense table and a drag-and-drop board, a lead page with the score breakdown and timeline, and charts for weekly volume, funnel, score distribution and sources.

## Honest scope

Approved replies, Slack alerts and CRM deals are logged on the lead's timeline and labelled **Preview** in the app. Nothing is sent to Gmail, Slack, HubSpot or Pipedrive yet. For a client, wiring those to their own accounts is the build.

## Technical highlights

- Next.js 16 App Router with Cache Components, React 19, TypeScript and Tailwind v4.
- Neon serverless Postgres: one jsonb row per workspace, written with a revision check so concurrent requests can't overwrite each other.
- Each visitor to the sample workspace gets a private seeded copy, deleted after 8 days without use.
- Input validated with Zod, a 16 KB body cap and per-IP rate limits; the lead's text goes to Claude marked as untrusted data.
- A Playwright suite of 60 checks covering auth, cross-workspace isolation, the inbound URL, the sample workspace and 390px mobile, run against the live site.

**Stack:** Next.js, React, TypeScript, Tailwind CSS, Neon Postgres, Anthropic SDK (Claude), Zod, React Flow, dnd-kit, Recharts, Playwright, Vercel.

## What a client gets

The same pipeline set up for their business: criteria and prices that fit their offer, their forms pointed at the inbound URL, and the Preview steps connected to their real CRM, Slack and email.
