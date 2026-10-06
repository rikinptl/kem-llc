import React from 'react'

export default function PageHeader({ title, subtitle }) {
  const lines = Array.isArray(title) ? title : [title]

  return (
    <header className="border-b border-slate-900/10 bg-white pt-28 pb-12 md:pt-32 md:pb-16">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">KEM</p>
        <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.2rem,5vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-kem-ink">
          {lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h1>
        {subtitle && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-kem-muted">{subtitle}</p>}
      </div>
    </header>
  )
}
