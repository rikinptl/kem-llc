import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getRouteMeta, NOINDEX_ROBOTS } from '../src/lib/routeMeta.js'

const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const nav = readFileSync(new URL('../src/components/Navigation.jsx', import.meta.url), 'utf8')
const footer = readFileSync(new URL('../src/components/Footer.jsx', import.meta.url), 'utf8')

describe('portal SEO', () => {
  const paths = [
    '/login',
    '/portal',
    '/portal/admin',
    '/portal/admin/clients',
    '/portal/admin/clients/abc',
    '/portal/admin/projects',
    '/portal/admin/invites',
    '/portal/invite/xyz',
  ]

  for (const path of paths) {
    it(`sets noindex on ${path}`, () => {
      assert.equal(getRouteMeta(path).robots, NOINDEX_ROBOTS)
    })
  }

  it('keeps portal and invite URLs out of the sitemap', () => {
    assert.equal(sitemap.includes('/portal'), false)
    assert.equal(sitemap.includes('/login'), false)
    assert.equal(sitemap.includes('invite'), false)
  })

  it('keeps the hashed asset cache header and portal robots headers', () => {
    const sources = vercel.headers.map((entry) => entry.source)
    assert.equal(sources.includes('/assets/(.*)'), true)
    const assets = vercel.headers.find((item) => item.source === '/assets/(.*)')
    const cache = assets.headers.find((header) => header.key === 'Cache-Control')
    assert.equal(cache.value, 'public, max-age=31536000, immutable')
    assert.equal(sources.includes('/login'), true)
    assert.equal(sources.includes('/portal'), true)
    assert.equal(sources.includes('/portal/(.*)'), true)
    for (const source of ['/login', '/portal', '/portal/(.*)']) {
      const entry = vercel.headers.find((item) => item.source === source)
      const robots = entry.headers.find((header) => header.key === 'X-Robots-Tag')
      assert.equal(robots.value, 'noindex, nofollow')
    }
  })

  it('keeps invite pages from granting access or writing data', () => {
    const invitePage = readFileSync(new URL('../src/pages/PortalInvite.jsx', import.meta.url), 'utf8')
    assert.equal(invitePage.includes('loadPortalData'), false)
    assert.equal(invitePage.includes('getInvite'), false)
    assert.equal(invitePage.includes('createInvite'), false)
    assert.match(invitePage, /Navigate to="\/login"/)
    assert.match(invitePage, /Navigate to="\/portal"/)
  })

  it('does not add portal admin or invite links to public nav', () => {
    assert.equal(nav.includes('/portal/admin'), false)
    assert.equal(nav.includes('/portal/invite'), false)
    assert.equal(footer.includes('/portal/admin'), false)
    assert.equal(footer.includes('/portal/invite'), false)
  })
})
