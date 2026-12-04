import Link from "next/link";

import { Logo } from "@/components/logo";

const COLUMNS = [
  { title: "Product", links: [["Overview", "/#product"], ["Routing", "/#routing"], ["Pricing", "/pricing"], ["Changelog", "/changelog"]] },
  { title: "Developers", links: [["Inbound URL", "/docs#inbound"], ["Scoring", "/docs#scoring"], ["Routing", "/docs#routing"], ["Limits", "/docs#limits"]] },
  { title: "Company", links: [["Security", "/security"], ["Sign in", "/login"], ["Create account", "/signup"]] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-3 max-w-[260px] text-[13px] leading-relaxed text-subtle">Inbound lead qualification for agencies, studios and consultancies.</p>
        </div>
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="text-[12px] font-medium text-muted">{column.title}</p>
            <ul className="mt-3 space-y-2 text-[13px] text-subtle">
              {column.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="hover:text-foreground">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[12px] text-subtle sm:px-6">
          <span>© 2026 Leadloop</span>
          <span>People and companies in the sample workspace are fictional.</span>
        </div>
      </div>
    </footer>
  );
}
