import Link from "next/link";

import { LogoMark } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="text-center">
        <LogoMark className="mx-auto size-8" />
        <p className="num mt-6 text-[12px] text-subtle">404</p>
        <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.03em]">This page doesn&apos;t exist.</h1>
        <p className="mt-2 text-[14px] text-muted">It may have been deleted, or it belongs to another workspace.</p>
        <div className="mt-6 flex justify-center gap-4 text-[13px]">
          <Link href="/app" className="text-accent-ink hover:underline">
            Go to the pipeline
          </Link>
          <Link href="/" className="text-muted hover:text-foreground">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
