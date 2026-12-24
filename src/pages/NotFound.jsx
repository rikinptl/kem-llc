import React from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="bg-white text-kem-ink">
      <section className="relative overflow-hidden pt-28 md:pt-36">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(11_27_51/0.07)_1px,transparent_1.4px)] bg-[size:24px_24px]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-[1440px] px-6 pb-20 lg:px-10 lg:pb-28">
          <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">404</p>
          <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.4rem,6vw,4.75rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-kem-ink">
            This page is not on the map.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-kem-muted">
            The link may be outdated, or the page may have moved. Head back home, or open Services and Products.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full bg-kem-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_32px_-12px_rgb(30_86_232/0.5)] hover:bg-[#163bb4]"
            >
              Home <span aria-hidden>→</span>
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center rounded-full border border-slate-900/15 px-6 py-3 text-sm font-semibold text-kem-ink hover:bg-kem-sky"
            >
              Services & Products
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
