import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { AddLeadButton } from "./add-lead";
import { CopyField } from "./copy-field";
import { SimulateLeadButton } from "./simulate-button";

/** What a new account sees before its first lead: three steps, each one real. */
export function FirstRun({ company, inboundUrl, welcome }: { company: string; inboundUrl: string; welcome: boolean }) {
  const curl = `curl -X POST ${inboundUrl} \\
  -H "content-type: application/json" \\
  -d '{"name":"Dana Whitfield","email":"dana@brightpath.example","company":"Brightpath","budget":"$25k","message":"Series A SaaS, 40 people. New marketing site in 6 weeks."}'`;

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10 lg:py-14" data-testid="first-run">
      <p className="num text-[11.5px] text-subtle">{welcome ? "workspace created" : "no leads yet"}</p>
      <h2 className="mt-2 text-[22px] font-semibold tracking-[-0.03em]">{welcome ? `Welcome. ${company} is set up.` : "Your pipeline is empty."}</h2>
      <p className="mt-1.5 max-w-[560px] text-[13.5px] leading-relaxed text-muted">
        Every enquiry that reaches Leadloop is scored against your profile, gets a drafted reply, and is routed to a call, a nurture sequence or the archive.
      </p>

      <ol className="mt-8 divide-y divide-border rounded-lg border border-border bg-surface">
        <li className="grid gap-3 p-4 sm:grid-cols-[28px_1fr]">
          <span className="num text-[12px] text-subtle">01</span>
          <div>
            <p className="text-[13.5px] font-medium">Describe who you sell to</p>
            <p className="mt-0.5 text-[12.5px] text-muted">Your offer, entry price and the five criteria leads are scored on. The defaults work; yours will work better.</p>
            <Link href="/app/settings" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-ink hover:underline">
              Open scoring profile <ArrowRight className="size-3" />
            </Link>
          </div>
        </li>
        <li className="grid gap-3 p-4 sm:grid-cols-[28px_1fr]">
          <span className="num text-[12px] text-subtle">02</span>
          <div className="min-w-0">
            <p className="text-[13.5px] font-medium">Point a form at your inbound URL</p>
            <p className="mt-0.5 text-[12.5px] text-muted">Website forms, Typeform, Zapier, n8n and Make can POST JSON or a plain form here. No header needed; the key is in the URL.</p>
            <CopyField value={inboundUrl} label="inbound URL" className="mt-2.5 h-8" testId="inbound-url" />
            <CopyField value={curl} label="curl example" className="mt-2" multiline />
          </div>
        </li>
        <li className="grid gap-3 p-4 sm:grid-cols-[28px_1fr]">
          <span className="num text-[12px] text-subtle">03</span>
          <div>
            <p className="text-[13.5px] font-medium">Or try it now</p>
            <p className="mt-0.5 text-[12.5px] text-muted">Add an enquiry you already have, or send a generated one through your routing.</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <AddLeadButton />
              <SimulateLeadButton />
            </div>
          </div>
        </li>
      </ol>
    </div>
  );
}
