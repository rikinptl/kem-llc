import React, { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import CaseStudyCard from '../components/case-studies/CaseStudyCard'
import CaseStudyFilters from '../components/case-studies/CaseStudyFilters'
import CaseStudyImage from '../components/case-studies/CaseStudyImage'
import CaseStudyNextSteps from '../components/case-studies/CaseStudyNextSteps'
import {
  CASE_STUDY_PILLARS,
  filterCaseStudies,
  getCaseStudyPillarLabel,
  sanitizeCaseStudyPillar,
} from '../data/caseStudies'

const FILTERS = [{ id: 'all', label: 'All' }, ...CASE_STUDY_PILLARS]

const CaseStudies = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activePillar = sanitizeCaseStudyPillar(searchParams.get('pillar'))
  const studies = useMemo(() => filterCaseStudies(activePillar), [activePillar])
  const activeLabel = getCaseStudyPillarLabel(activePillar)

  const setPillar = (pillarId) => {
    const next = sanitizeCaseStudyPillar(pillarId)
    if (next === 'all') {
      setSearchParams({}, { replace: true })
      return
    }
    setSearchParams({ pillar: next }, { replace: true })
  }

  return (
    <div className="landing-page">
      <PageHeader
        title="Case studies"
        subtitle="Anonymized write-ups of integration, infrastructure, and automation problems KEM takes on. Names and identifying details are omitted."
      />

      <section className="relative px-6 lg:px-12 pb-8 -mt-4">
        <div className="max-w-7xl mx-auto rounded-3xl overflow-hidden min-h-[200px] md:min-h-[260px] relative bg-slate-900">
          <CaseStudyImage
            photoId="photo-1522071820081-009f0129c71c"
            alt="Team collaborating on technical problem solving"
            width={1600}
            height={640}
            sizes="(min-width: 1280px) 1280px, 100vw"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-slate-950/80" />
          <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-14 md:py-20">
            <p className="text-kem-accent-light text-xs font-bold uppercase tracking-[0.2em] mb-3">How we solve hard problems</p>
            <p className="text-white/90 text-lg md:text-xl max-w-2xl leading-relaxed font-light">
              Practical workarounds and durable fixes, written so another team can follow the same path.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section pt-8 md:pt-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-500 text-sm mb-6 max-w-xl mx-auto">
            Filter by the service pillar that matches the work.
          </p>
          <CaseStudyFilters filters={FILTERS} activeId={activePillar} onChange={setPillar} />
          <p className="sr-only" aria-live="polite">
            Showing {studies.length} {studies.length === 1 ? 'case study' : 'case studies'}
            {activePillar === 'all' ? '' : ` for ${activeLabel}`}.
          </p>
          <div
            id="case-study-panel"
            role="tabpanel"
            aria-labelledby={`case-study-tab-${activePillar}`}
            className="mt-10"
          >
            {studies.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6 md:gap-8">
                {studies.map((study, index) => (
                  <CaseStudyCard key={study.slug} study={study} index={index} />
                ))}
              </div>
            ) : (
              <p className="text-center text-slate-600">No case studies in this pillar yet.</p>
            )}
          </div>
        </div>
      </section>

      <CaseStudyNextSteps
        pillar={activePillar}
        heading={activePillar === 'all' ? 'Have a problem worth documenting?' : `Need help with ${activeLabel}?`}
      />
    </div>
  )
}

export default CaseStudies
