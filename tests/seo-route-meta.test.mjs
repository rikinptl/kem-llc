import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CASE_STUDIES } from '../src/data/caseStudies.js'
import {
  DEFAULT_ROBOTS,
  NOINDEX_ROBOTS,
  SITE_ORIGIN,
  canonicalUrl,
  getRouteMeta,
} from '../src/lib/routeMeta.js'

const ROOT = new URL('..', import.meta.url).pathname
const SITEMAP_PATH = join(ROOT, 'public/sitemap.xml')

const STATIC_PUBLIC_PATHS = [
  '/',
  '/services',
  '/solutions',
  '/infrastructure',
  '/case-studies',
  '/contact',
]

function expectedPublicUrls() {
  const staticUrls = STATIC_PUBLIC_PATHS.map((path) =>
    path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`
  )
  const caseStudyUrls = CASE_STUDIES.map(
    (study) => `${SITE_ORIGIN}/case-studies/${study.slug}`
  )
  return [...staticUrls, ...caseStudyUrls]
}

function sitemapLocs(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
}

describe('case study route metadata', () => {
  it('returns indexable metadata and canonical URLs for valid case study slugs', () => {
    assert.ok(CASE_STUDIES.length > 0)

    for (const study of CASE_STUDIES) {
      const pathname = `/case-studies/${study.slug}`
      const meta = getRouteMeta(pathname)

      assert.equal(meta.robots, DEFAULT_ROBOTS, pathname)
      assert.equal(meta.title, `${study.title} | KEM LLC`, pathname)
      assert.equal(meta.description, study.excerpt, pathname)
      assert.equal(meta.canonicalPath, pathname, pathname)
      assert.equal(
        canonicalUrl(meta.canonicalPath),
        `${SITE_ORIGIN}/case-studies/${study.slug}`,
        pathname
      )
    }
  })

  it('sets noindex, nofollow on unknown case study slug fallbacks', () => {
    const unknownPaths = [
      '/case-studies/does-not-exist',
      '/case-studies/unknown-slug',
      '/case-studies/retail-inventory-rate-limit-missing',
    ]

    for (const pathname of unknownPaths) {
      const meta = getRouteMeta(pathname)
      assert.equal(meta.robots, NOINDEX_ROBOTS, pathname)
      assert.equal(meta.robots, 'noindex, nofollow', pathname)
    }
  })
})

describe('public sitemap', () => {
  it('lists every case study detail URL and every expected public URL', () => {
    const xml = readFileSync(SITEMAP_PATH, 'utf8')
    const locs = sitemapLocs(xml)
    const expected = expectedPublicUrls()

    assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/)
    assert.equal(CASE_STUDIES.length, 7)
    assert.equal(expected.length, 13)
    assert.equal(locs.length, expected.length)

    for (const study of CASE_STUDIES) {
      const url = `${SITE_ORIGIN}/case-studies/${study.slug}`
      assert.ok(locs.includes(url), url)
    }

    for (const url of expected) {
      assert.ok(locs.includes(url), url)
    }

    assert.deepEqual(locs, expected)
  })
})
