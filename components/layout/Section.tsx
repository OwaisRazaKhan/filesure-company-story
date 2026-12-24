export function Section({ id, title, intro, alt, children }: { id: string; title: string; intro?: string; alt?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={alt ? 'bg-alt' : ''}>
      <div className="wrap py-16 md:py-24">
        <h2 id={`${id}-title`} className="max-w-[24ch] text-[26px] leading-tight font-normal tracking-[-0.02em] text-balance md:text-[32px]">{title}</h2>
        {intro && <p className="mt-3 max-w-[62ch] text-muted">{intro}</p>}
        <div className="mt-8 md:mt-12">{children}</div>
      </div>
    </section>
  );
}
