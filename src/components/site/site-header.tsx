import Link from "next/link";

import { Logo } from "@/components/logo";
import { LinkButton } from "@/components/ui/button";

const LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
  { href: "/changelog", label: "Changelog" },
  { href: "/security", label: "Security" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-[1160px] items-center gap-7 px-4 sm:px-6">
        <Link href="/" aria-label="Leadloop home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-5 text-[13px] text-muted md:flex" aria-label="Main">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <Link href="/login" className="px-2 text-[13px] text-muted transition-colors hover:text-foreground">
            Sign in
          </Link>
          <LinkButton href="/signup" size="sm">
            Get started
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
