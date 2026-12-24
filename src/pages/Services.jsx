import React from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import StructuredData from '../components/StructuredData'
import { SERVICES_JSON_LD } from '../lib/structuredData'
import { buildContactHref } from '../lib/contactContext'

const EXTERNAL = { target: '_blank', rel: 'noopener noreferrer' }

const SHANTAM_CAPABILITIES = [
  {
    title: 'Missed-call text back & instant lead bookings',
    body: 'Replies to missed calls, Instagram DMs, and WhatsApp, then books open slots onto Google Calendar.',
  },
  {
    title: 'Reviews, quotes & invoice follow-ups',
    body: 'Drafts Google review replies, fast job estimates, and appointment and unpaid invoice reminders with 1-tap approval.',
  },
  {
    title: 'Custom AI agents, RAG & workflow automation',
    body: 'Purpose-built chatbots, document-grounded knowledge assistants, and process automations with human review and handoff.',
  },
  {
    title: 'AI strategy, integration & ongoing support',
    body: 'Use-case discovery, existing tool integration, data prep and fine-tuning, plus post-launch monitoring and support.',
  },
]

const SHANTAM_LINKS = [
  { href: 'https://shantamlabs.us', label: 'Visit Shantam Labs' },
  { href: 'https://shantamlabs.us/services', label: 'Services' },
  { href: 'https://shantamlabs.us/how-we-work', label: 'How we work' },
  { href: 'https://shantamlabs.us/contact', label: 'Contact' },
]

const BIDBEACON_FEATURES = [
  {
    title: 'Plain-English SAM.gov Search',
    body: 'Surface local, small-business set-aside federal contracts without memorizing NAICS codes.',
  },
  {
    title: '50-Page PDF X-Ray & Hidden-Catch Alerts',
    body: 'Decodes long Statement of Work PDFs into payout, location, and deadline, and flags mandatory site walks or certifications.',
  },
  {
    title: 'Go/Skip Fit Verdict & Ready-to-Send Pitch',
    body: 'Scores contract fit and generates a tailored capability opener and submission checklist.',
  },
  {
    title: 'Bid Pipeline & AI Workspace',
    body: 'Track opportunities from Matched → X-Rayed → Bidding → Submitted with saved searches and an AI contract advisor.',
  },
]

const BIDBEACON_LINKS = [
  { href: 'https://bidbeacon.us', label: 'Visit BidBeacon' },
  { href: 'https://bidbeacon.us/login?mode=trial', label: 'Start 7-day free trial' },
  { href: 'https://bidbeacon.us/#demos', label: 'Interactive demo' },
  { href: 'https://bidbeacon.us/#how-it-works', label: 'How it works' },
  { href: 'https://bidbeacon.us/#pricing', label: 'Pricing' },
]

function ExternalAnchor({ href, className, children, label }) {
  return (
    <a href={href} className={className} data-cta-label={label} {...EXTERNAL}>
      {children}
    </a>
  )
}

function LinkPills({ links, primaryHref }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      {links.map((link) => {
        const primary = link.href === primaryHref
        return (
          <ExternalAnchor
            key={link.href}
            href={link.href}
            label={link.label}
            className={
              primary
                ? 'inline-flex items-center gap-2 rounded-full bg-kem-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_32px_-12px_rgb(30_86_232/0.5)] hover:bg-[#163bb4]'
                : 'inline-flex items-center rounded-full border border-slate-900/15 px-5 py-2.5 text-sm font-semibold text-kem-ink hover:bg-kem-sky'
            }
          >
            {link.label}
            {primary ? <span aria-hidden>→</span> : null}
          </ExternalAnchor>
        )
      })}
    </div>
  )
}

export default function Services() {
  return (
    <div className="landing-page bg-white text-kem-ink">
      <StructuredData id="kem-services-jsonld" data={SERVICES_JSON_LD} />
      <PageHeader
        title="Services & Products"
        subtitle="KEM LLC brands and products for local businesses: AI workflows that keep customer conversations moving, and a simpler way to find and bid on federal contracts."
      />

      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            to="/services#shantam-labs"
            className="group rounded-2xl border border-slate-900/10 bg-white p-7 shadow-[0_2px_8px_-2px_rgb(11_27_51/0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-16px_rgb(30_86_232/0.18)]"
          >
            <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">Services</p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">Shantam Labs</h2>
            <p className="mt-3 text-sm leading-relaxed text-kem-muted">
              A brand of KEM LLC. Done-for-you AI workflows for local businesses.
            </p>
            <p className="mt-6 text-sm font-semibold text-kem-accent">
              Explore <span className="inline-block transition group-hover:translate-x-0.5">→</span>
            </p>
          </Link>
          <Link
            to="/services#bidbeacon"
            className="group rounded-2xl border border-slate-900/10 bg-white p-7 shadow-[0_2px_8px_-2px_rgb(11_27_51/0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-16px_rgb(30_86_232/0.18)]"
          >
            <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">Product</p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">BidBeacon</h2>
            <p className="mt-3 text-sm leading-relaxed text-kem-muted">
              Government contracts, made simple for everyday small businesses.
            </p>
            <p className="mt-6 text-sm font-semibold text-kem-accent">
              Explore <span className="inline-block transition group-hover:translate-x-0.5">→</span>
            </p>
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to={buildContactHref({ topic: 'shantam-labs', source: 'services' })}
            className="inline-flex items-center rounded-full border border-slate-900/15 px-5 py-2.5 text-sm font-semibold text-kem-ink hover:bg-kem-sky"
          >
            Talk about Shantam Labs
          </Link>
          <Link
            to={buildContactHref({ topic: 'bidbeacon', source: 'services' })}
            className="inline-flex items-center rounded-full border border-slate-900/15 px-5 py-2.5 text-sm font-semibold text-kem-ink hover:bg-kem-sky"
          >
            Talk about BidBeacon
          </Link>
        </div>
      </section>

      <section id="shantam-labs" className="scroll-mt-24 bg-kem-sky">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-28">
          <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">Services · A brand of KEM LLC</p>
          <h2 className="mt-3 max-w-3xl font-display text-[clamp(1.9rem,4vw,3.25rem)] font-semibold tracking-[-0.03em]">
            Shantam Labs
          </h2>
          <p className="mt-4 max-w-2xl font-display text-xl font-semibold tracking-tight text-kem-ink">
            AI Workflows for Local Businesses
          </p>
          <p className="mt-2 max-w-2xl text-lg text-kem-muted">Never miss a customer. Even when you&apos;re busy.</p>
          <p className="mt-6 max-w-3xl leading-relaxed text-kem-muted">
            Shantam Labs, a brand of KEM LLC, builds done-for-you AI workflows for local businesses that handle
            missed-call text back, Instagram and WhatsApp replies, bookings, Google review replies, fast job quotes,
            and unpaid invoice reminders, connected to the apps they already use, with 1-tap human approval before
            important steps go out.
          </p>

          <div className="mt-10 rounded-2xl border border-slate-900/10 bg-white p-6 shadow-[0_10px_28px_-12px_rgb(11_27_51/0.12)] md:p-8">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-kem-accent">Who it&apos;s for</p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-kem-muted md:text-base">
              Local businesses and teams automating repetitive customer communication and day-to-day ops without
              replacing their existing tools (phone, Instagram, WhatsApp, Google Calendar, Google Reviews, email,
              invoicing).
            </p>
          </div>

          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {SHANTAM_CAPABILITIES.map((item, index) => (
              <li
                key={item.title}
                className="rounded-2xl border border-slate-900/10 bg-white p-6 shadow-[0_10px_28px_-12px_rgb(11_27_51/0.12)]"
              >
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-kem-accent">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-kem-muted">{item.body}</p>
              </li>
            ))}
          </ol>

          <LinkPills links={SHANTAM_LINKS} primaryHref="https://shantamlabs.us" />
          <p className="mt-6">
            <Link
              to={buildContactHref({ topic: 'shantam-labs', source: 'services' })}
              className="inline-flex items-center gap-2 text-sm font-semibold text-kem-accent hover:underline"
            >
              Ask KEM about Shantam Labs <span aria-hidden>→</span>
            </Link>
          </p>
        </div>
      </section>

      <section id="bidbeacon" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-28">
          <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">Product</p>
          <h2 className="mt-3 max-w-3xl font-display text-[clamp(1.9rem,4vw,3.25rem)] font-semibold tracking-[-0.03em]">
            BidBeacon
          </h2>
          <p className="mt-4 max-w-2xl font-display text-xl font-semibold tracking-tight text-kem-ink">
            Government contracts, made simple
          </p>
          <p className="mt-6 max-w-3xl leading-relaxed text-kem-muted">
            Find active federal contracts on SAM.gov, scan 50-page solicitation PDFs in seconds, and get a
            ready-to-send pitch, built for everyday small businesses.
          </p>

          <div className="mt-10 rounded-2xl border border-slate-900/10 bg-kem-sky p-6 md:p-8">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-kem-accent">Who it&apos;s for</p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-kem-muted md:text-base">
              Everyday small businesses and local contractors (for example janitorial and cleaning, HVAC,
              groundskeeping, and IT) who want to find and bid on federal contracts without a dedicated capture team
              or memorizing NAICS codes.
            </p>
          </div>

          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {BIDBEACON_FEATURES.map((item, index) => (
              <li
                key={item.title}
                className="rounded-2xl border border-slate-900/10 bg-white p-6 shadow-[0_10px_28px_-12px_rgb(11_27_51/0.12)]"
              >
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-kem-accent">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-kem-muted">{item.body}</p>
              </li>
            ))}
          </ol>

          <LinkPills links={BIDBEACON_LINKS} primaryHref="https://bidbeacon.us" />
          <p className="mt-4 text-sm text-kem-muted">Start a 7-day free trial. No card needed.</p>
          <p className="mt-4">
            <Link
              to={buildContactHref({ topic: 'bidbeacon', source: 'services' })}
              className="inline-flex items-center gap-2 text-sm font-semibold text-kem-accent hover:underline"
            >
              Ask KEM about BidBeacon <span aria-hidden>→</span>
            </Link>
          </p>

          <p className="mt-10 max-w-3xl rounded-2xl border border-slate-900/10 bg-kem-sky px-5 py-4 text-sm leading-relaxed text-kem-muted">
            BidBeacon is an independent product. It is not affiliated with or endorsed by SAM.gov, GSA, or any U.S.
            government agency.
          </p>
        </div>
      </section>

      <section className="bg-kem-night text-white">
        <div className="mx-auto max-w-[1440px] px-6 py-20 text-center lg:px-10 lg:py-28">
          <h2 className="font-display text-[clamp(2rem,5vw,4rem)] font-semibold tracking-[-0.03em] text-white">
            Need something scoped to your team?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[#93a6bd]">
            Talk with KEM about automation, infrastructure, and software, or start with Shantam Labs or BidBeacon.
          </p>
          <Link
            to={buildContactHref({ topic: 'scoped-project', source: 'services' })}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-kem-ink"
          >
            Start a project <span aria-hidden>→</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
