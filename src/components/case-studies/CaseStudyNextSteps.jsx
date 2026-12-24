import React from 'react'
import { Link } from 'react-router-dom'
import { buildContactHref } from '../../lib/contactContext'

const EXTERNAL = { target: '_blank', rel: 'noopener noreferrer' }

const CaseStudyNextSteps = ({ pillar = 'scoped-project', heading = 'Have a similar problem?' }) => {
  const contactHref = buildContactHref({
    topic: pillar && pillar !== 'all' ? pillar : 'scoped-project',
    source: 'case-studies',
  })

  return (
    <section className="landing-section bg-kem-sky-deep border-t border-slate-200">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="font-display font-extrabold text-2xl text-slate-900 mb-4">{heading}</h2>
        <p className="text-slate-600 mb-8 leading-relaxed">
          Tell us the workflow, constraint, or cutover you are facing. We will scope a concrete next step.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          <Link to={contactHref} className="landing-pill-primary">
            Discuss this with KEM
          </Link>
          <a
            href="https://shantamlabs.us"
            className="landing-pill-secondary"
            {...EXTERNAL}
          >
            Visit Shantam Labs
          </a>
          <a
            href="https://bidbeacon.us"
            className="landing-pill-secondary"
            {...EXTERNAL}
          >
            Visit BidBeacon
          </a>
        </div>
        <div className="grid gap-4 text-left md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">Brand of KEM LLC</p>
            <h3 className="font-display font-bold text-lg text-slate-900 mb-2">Shantam Labs</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              Shantam Labs, a brand of KEM LLC, builds done-for-you AI workflows for local businesses, with human
              approval before important steps go out.
            </p>
            <div className="flex flex-wrap gap-3 text-sm font-semibold">
              <a href="https://shantamlabs.us/services" className="text-slate-900 underline-offset-2 hover:underline" {...EXTERNAL}>
                Services
              </a>
              <a href="https://shantamlabs.us/how-we-work" className="text-slate-900 underline-offset-2 hover:underline" {...EXTERNAL}>
                How we work
              </a>
              <a href="https://shantamlabs.us/contact" className="text-slate-900 underline-offset-2 hover:underline" {...EXTERNAL}>
                Contact
              </a>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">KEM LLC product</p>
            <h3 className="font-display font-bold text-lg text-slate-900 mb-2">BidBeacon</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              BidBeacon helps everyday small businesses find and review federal contract opportunities in plain
              English.
            </p>
            <div className="flex flex-wrap gap-3 text-sm font-semibold">
              <a href="https://bidbeacon.us/login?mode=trial" className="text-slate-900 underline-offset-2 hover:underline" {...EXTERNAL}>
                Start a trial
              </a>
              <a href="https://bidbeacon.us/#demos" className="text-slate-900 underline-offset-2 hover:underline" {...EXTERNAL}>
                Demos
              </a>
              <a href="https://bidbeacon.us/#how-we-work" className="text-slate-900 underline-offset-2 hover:underline" {...EXTERNAL}>
                How we work
              </a>
              <a href="https://bidbeacon.us/#pricing" className="text-slate-900 underline-offset-2 hover:underline" {...EXTERNAL}>
                Pricing
              </a>
            </div>
            <p className="mt-4 text-xs text-slate-500 leading-relaxed">
              BidBeacon is an independent product. It is not affiliated with or endorsed by SAM.gov, GSA, or any
              U.S. government agency.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default CaseStudyNextSteps
