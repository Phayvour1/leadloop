# Case study: Leadloop, an AI lead-qualification agent

*Demo project. "Northwind Studio" and every lead, company and metric shown are fictional.*

## Problem
Service businesses lose deals in the first hour. Leads land in forms, inboxes and Zapier, and someone has to read each one, judge it and write a reply. A good lead waits half a day for that reply, and the team spends its mornings on spam and vendor pitches.

## Solution
I built Leadloop, an AI agent for that first hour. Claude scores each lead against the ideal customer profile, gives a reason a human can read, and drafts a reply in the brand's tone. A visual workflow then books the call, nurtures the lead or archives it.

## Key features
- Drag-and-drop pipeline with AI score, tier and reasoning on every card
- Lead detail with a weighted score breakdown and an editable AI draft (regenerate, shorten, make more formal, approve)
- React Flow workflow builder with a live, animated test run
- Editable ICP, tone of voice, integrations and webhook settings
- Insights: speed-to-lead, funnel, score distribution, sources
- Demo mode with deterministic fallbacks, so it works without an API key

## Tech stack
Next.js 16, React 19, TypeScript, Tailwind v4, Anthropic SDK with Claude structured outputs, Zod, React Flow, dnd-kit, Recharts, Framer Motion, and Playwright.

## What a client gets
A production-shaped codebase with a typed repository layer ready for Postgres, a server-side workflow engine, validation, rate limits and a fallback for every AI call. It ships with end-to-end tests and deploys to Vercel in one click. I can adapt it to your CRM, inbox and ICP in days.
