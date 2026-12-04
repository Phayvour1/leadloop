export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="border-b border-border">
      <div className="mx-auto max-w-[1160px] px-4 pt-14 pb-10 sm:px-6 lg:pt-20">
        <p className="num text-[12px] text-accent-ink">{eyebrow}</p>
        <h1 className="mt-3 max-w-[760px] text-[34px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance sm:text-[44px]">{title}</h1>
        {children && <div className="mt-4 max-w-[620px] text-[15px] leading-relaxed text-muted">{children}</div>}
      </div>
    </div>
  );
}
