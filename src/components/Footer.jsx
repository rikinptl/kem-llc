import React from 'react'
import { Link } from 'react-router-dom'

const COLUMNS = [
  {
    heading: 'Work',
    links: [
      { to: '/solutions', label: 'Solutions' },
      { to: '/infrastructure', label: 'Infrastructure' },
      { to: '/services', label: 'Services & Products' },
      { to: '/case-studies', label: 'Case studies' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { to: '/contact', label: 'Start a project' },
      { to: '/login', label: 'Portal' },
    ],
  },
]

const STRIP = [
  'AUTOMATION',
  'CLOUD',
  'APPS',
  'OBSERVABILITY',
  'AI AGENTS',
  'INFRASTRUCTURE',
]

export default function Footer() {
  return (
    <footer className="bg-kem-night text-white">
      <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <p className="font-display text-3xl font-semibold tracking-tight">
              KEM
              <span className="ml-1 inline-block h-2 w-2 rounded-full bg-[#e5b34e]" aria-hidden />
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#93a6bd]">
              Intelligence, uncomplicated. Automation, infrastructure, and software for teams that ship.
            </p>
            <Link
              to="/contact"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-kem-ink"
            >
              Start a project <span aria-hidden>→</span>
            </Link>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.heading} className="md:col-span-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7f92aa]">{col.heading}</p>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-sm text-[#e7eef7] hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-[#93a6bd] md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} KEM. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <a href="mailto:kem.sales.us@gmail.com" className="hover:text-white">
              kem.sales.us@gmail.com
            </a>
            <a href="tel:+14694652048" className="hover:text-white">
              +1 (469) 465-2048
            </a>
          </div>
        </div>
      </div>
      <div className="marquee-mask border-t border-white/10 py-3">
        <div className="marquee-track flex w-max gap-8 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.18em] text-[#93a6bd]">
          {[...STRIP, ...STRIP].map((item, i) => (
            <span key={`${item}-${i}`}>{item}</span>
          ))}
        </div>
      </div>
    </footer>
  )
}
