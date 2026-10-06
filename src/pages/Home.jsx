import React from 'react'
import { Link } from 'react-router-dom'

const STRIP = [
  'AUTOMATION',
  'CLOUD INFRASTRUCTURE',
  'CUSTOM SOFTWARE',
  'AI AGENTS',
  'OBSERVABILITY',
  'CI/CD',
  'DATA PIPELINES',
]

const STEPS = [
  {
    n: '01',
    title: 'Scope',
    body: 'We start with the workflow that is actually costing you time. Honest estimates, a concrete plan, no bait-and-switch proposals.',
  },
  {
    n: '02',
    title: 'Build',
    body: 'Automation, infrastructure, and product surfaces — matched to your stack, pace, and compliance. Your team stays in the loop.',
  },
  {
    n: '03',
    title: 'Ship',
    body: 'Dashboards, alerts, and deploys land in one view. We leave you with systems your people can run, not a slide deck.',
  },
]

const CARDS = [
  {
    title: 'See what’s running',
    body: 'Observability wired into automation so the team ships instead of firefighting.',
    to: '/solutions',
  },
  {
    title: 'Infrastructure that holds',
    body: 'Cloud, CI/CD, and the plumbing under the product — built to move with you.',
    to: '/infrastructure',
  },
  {
    title: 'Work you can point at',
    body: 'Case studies from teams that needed less toil and more shipping.',
    to: '/case-studies',
  },
]

export default function Home() {
  return (
    <div className="bg-white text-kem-ink">
      <section className="relative overflow-hidden pt-28 md:pt-36">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(11_27_51/0.07)_1px,transparent_1.4px)] bg-[size:24px_24px]" aria-hidden />
        <div className="relative mx-auto max-w-[1440px] px-6 pb-16 lg:px-10 lg:pb-24">
          <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">KEM · Intelligence, uncomplicated</p>
          <h1 className="mt-5 max-w-5xl font-display text-[clamp(2.75rem,7.2vw,6.5rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-kem-ink">
            Tech for teams
            <br />
            that ship.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-kem-muted">
            Automation, infrastructure, and software — scoped honestly, built to run, and handed back to the people who own the work.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full bg-kem-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_32px_-12px_rgb(30_86_232/0.5)] hover:bg-[#163bb4]"
            >
              Start a project <span aria-hidden>→</span>
            </Link>
            <Link
              to="/solutions"
              className="inline-flex items-center rounded-full border border-slate-900/15 px-6 py-3 text-sm font-semibold text-kem-ink hover:bg-kem-sky"
            >
              See how we work
            </Link>
          </div>
        </div>

        <div className="marquee-mask border-y border-slate-900/10 bg-kem-sky py-3">
          <div className="marquee-track flex w-max gap-8 whitespace-nowrap font-mono text-[12px] uppercase tracking-[0.16em] text-kem-muted">
            {[...STRIP, ...STRIP].map((item, i) => (
              <span key={`${item}-${i}`}>· {item}</span>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-28">
        <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">How it works</p>
        <h2 className="mt-3 max-w-3xl font-display text-[clamp(1.9rem,4vw,3.25rem)] font-semibold tracking-[-0.03em]">
          Three steps. One loop.
        </h2>
        <p className="mt-4 max-w-xl text-kem-muted">
          We don’t sell a platform and disappear. Scope, build, ship — then your team runs it.
        </p>
        <ol className="mt-12 grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.n} className="rounded-2xl border border-slate-900/10 bg-white p-6 shadow-[0_10px_28px_-12px_rgb(11_27_51/0.12)]">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-kem-accent">{step.n}</p>
              <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-kem-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-kem-sky">
        <div className="mx-auto grid max-w-[1440px] gap-4 px-6 py-20 md:grid-cols-3 lg:px-10 lg:py-28">
          {CARDS.map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group rounded-2xl border border-slate-900/10 bg-white p-7 shadow-[0_2px_8px_-2px_rgb(11_27_51/0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-16px_rgb(30_86_232/0.18)]"
            >
              <h3 className="font-display text-xl font-semibold tracking-tight">{card.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-kem-muted">{card.body}</p>
              <p className="mt-6 text-sm font-semibold text-kem-accent">
                Open <span className="inline-block transition group-hover:translate-x-0.5">→</span>
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-kem-night text-white">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-6 py-20 lg:grid-cols-2 lg:px-10 lg:py-28">
          <div>
            <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-[#5ac8fa]">Why teams stay</p>
            <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3.25rem)] font-semibold tracking-[-0.03em] text-white">
              Outcomes, not slide decks.
            </h2>
            <p className="mt-4 max-w-lg text-[#93a6bd]">
              KEM is how ambitious teams ship automation, infrastructure, and software — measured in systems that stay up, not in hours billed.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {['Honest scoping', 'Your stack, not ours', 'Human sign-off', 'Systems you can run'].map((item) => (
              <li key={item} className="rounded-2xl border border-white/10 bg-[#121c2e] px-5 py-4 text-sm text-[#e7eef7]">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-20 text-center lg:px-10 lg:py-28">
        <h2 className="font-display text-[clamp(2rem,5vw,4rem)] font-semibold tracking-[-0.03em]">
          Tell us what should stop being manual.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-kem-muted">Twenty minutes. Your workflow. A concrete next step — no pitch deck.</p>
        <Link
          to="/contact"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-kem-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_32px_-12px_rgb(30_86_232/0.5)] hover:bg-[#163bb4]"
        >
          Book a conversation <span aria-hidden>→</span>
        </Link>
      </section>
    </div>
  )
}
