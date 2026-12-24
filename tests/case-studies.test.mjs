import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  CASE_STUDIES,
  CASE_STUDY_PILLARS,
  filterCaseStudies,
  getCaseStudy,
  sanitizeCaseStudyPillar,
} from '../src/data/caseStudies.js'
import { unsplashImageUrl, unsplashSrcSet } from '../src/lib/unsplashImage.js'
import { buildContactHref } from '../src/lib/contactContext.js'

const ROOT = new URL('..', import.meta.url).pathname
const EM_DASH = '\u2014'
const SCAN_DIRS = ['src', 'public']
const ALLOWED_SHANTAM = new Set([
  'https://shantamlabs.us',
  'https://shantamlabs.us/services',
  'https://shantamlabs.us/how-we-work',
  'https://shantamlabs.us/contact',
])
const ALLOWED_BIDBEACON = new Set([
  'https://bidbeacon.us',
  'https://bidbeacon.us/login?mode=trial',
  'https://bidbeacon.us/#demos',
  'https://bidbeacon.us/#how-we-work',
  'https://bidbeacon.us/#pricing',
])

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    const stats = statSync(path)
    if (stats.isDirectory()) walk(path, files)
    else files.push(path)
  }
  return files
}

function collectSourceFiles() {
  return SCAN_DIRS.flatMap((dir) => walk(join(ROOT, dir)))
}

describe('case study pillars', () => {
  it('filters studies by service pillar and falls back to all', () => {
    assert.equal(sanitizeCaseStudyPillar('DevOps'), 'devops')
    assert.equal(sanitizeCaseStudyPillar('unknown'), 'all')
    assert.equal(filterCaseStudies('all').length, CASE_STUDIES.length)
    const devops = filterCaseStudies('devops')
    assert.ok(devops.length >= 1)
    assert.ok(devops.every((study) => study.pillar === 'devops'))
    assert.equal(getCaseStudy('retail-inventory-rate-limit')?.pillar, 'devops')
  })

  it('maps every study to a known pillar and a contact topic', () => {
    const pillarIds = new Set(CASE_STUDY_PILLARS.map((pillar) => pillar.id))
    for (const study of CASE_STUDIES) {
      assert.ok(pillarIds.has(study.pillar), study.slug)
      assert.equal(
        buildContactHref({ topic: study.pillar, source: 'case-studies' }),
        `/contact?topic=${study.pillar}&source=case-studies`
      )
    }
  })

  it('keeps case study copy free of percentage claims and testimonials', () => {
    for (const study of CASE_STUDIES) {
      const blob = [study.title, study.excerpt, study.challenge, study.workaround, study.innovation, ...study.outcome].join(' ')
      assert.doesNotMatch(blob, /%/)
      assert.equal(study.quote, undefined)
      assert.equal(study.role, undefined)
    }
  })
})

describe('unsplash image helpers', () => {
  it('builds mobile-first Unsplash URLs with format, crop, and quality', () => {
    const url = unsplashImageUrl('photo-1441986300917-64674bd600d8', 768)
    assert.equal(
      url,
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=768&q=75'
    )
    const srcSet = unsplashSrcSet('photo-1441986300917-64674bd600d8')
    assert.match(srcSet, /w=480&q=75 480w/)
    assert.match(srcSet, /w=768&q=75 768w/)
    assert.match(srcSet, /w=1200&q=75 1200w/)
    assert.match(srcSet, /w=1600&q=75 1600w/)
  })
})

describe('brand and copy constraints', () => {
  it('keeps em dashes out of src and public', () => {
    for (const file of collectSourceFiles()) {
      const text = readFileSync(file, 'utf8')
      assert.equal(text.includes(EM_DASH), false, file)
    }
  })

  it('uses only verified Shantam Labs and BidBeacon URLs in case study UI', () => {
    const files = [
      'src/pages/CaseStudies.jsx',
      'src/pages/CaseStudyDetail.jsx',
      'src/components/case-studies/CaseStudyNextSteps.jsx',
    ]
    const hrefs = files.flatMap((file) => {
      const text = readFileSync(join(ROOT, file), 'utf8')
      return [...text.matchAll(/https:\/\/(?:shantamlabs|bidbeacon)\.[^"'`\s]+/g)].map((match) => match[0])
    })
    assert.ok(hrefs.length > 0)
    for (const href of hrefs) {
      if (href.startsWith('https://shantamlabs.us')) {
        assert.ok(ALLOWED_SHANTAM.has(href), href)
      } else {
        assert.ok(ALLOWED_BIDBEACON.has(href), href)
      }
    }
  })

  it('does not mention retired preview hosts or GitHub repos in case study UI', () => {
    const files = [
      'src/pages/CaseStudies.jsx',
      'src/pages/CaseStudyDetail.jsx',
      'src/components/case-studies/CaseStudyNextSteps.jsx',
      'src/data/caseStudies.js',
    ]
    for (const file of files) {
      const text = readFileSync(join(ROOT, file), 'utf8')
      assert.doesNotMatch(text, /shantamlabs\.vercel\.app/)
      assert.doesNotMatch(text, /gov-cntrct\.vercel\.app/)
      assert.doesNotMatch(text, /github\.com/)
    }
  })
})
