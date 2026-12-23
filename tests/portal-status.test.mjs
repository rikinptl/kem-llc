import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  deriveSiteHealth,
  filterRunsByStatus,
  filterSitesByHealth,
  formatFailureDetails,
  formatSiteTimestamp,
  summarizeRunFailure,
} from '../src/lib/portalStatus.js'

const liveHealthy = {
  name: 'Harbor Dental',
  liveUrl: 'https://harbor-dental.kem-llc.pages.dev',
  scrapedStatus: 'done',
  siteCreatedAt: '2026-12-20T15:04:00.000Z',
  mapsUrl: 'https://maps.google.com/?q=harbor',
}

const liveDegraded = {
  name: 'Oak Cafe',
  liveUrl: 'https://oak-cafe.kem-llc.pages.dev',
  scrapedStatus: 'done',
  siteCreatedAt: '',
  mapsUrl: '',
}

const failedDeploy = {
  name: 'River Gym',
  liveUrl: '',
  scrapedStatus: 'done',
  siteCreatedAt: '',
}

const queuedLead = {
  name: 'Pending Shop',
  liveUrl: '',
  scrapedStatus: '',
}

describe('deriveSiteHealth', () => {
  it('marks a live site with a created timestamp as healthy', () => {
    const health = deriveSiteHealth(liveHealthy)
    assert.equal(health.id, 'healthy')
    assert.equal(health.label, 'Live')
    assert.equal(health.kind, 'success')
  })

  it('marks a live site missing created date or maps listing as degraded', () => {
    const health = deriveSiteHealth(liveDegraded)
    assert.equal(health.id, 'degraded')
    assert.equal(health.kind, 'pending')
  })

  it('marks scraped leads without a live URL as failed', () => {
    const health = deriveSiteHealth(failedDeploy)
    assert.equal(health.id, 'failed')
    assert.equal(health.kind, 'danger')
    assert.match(health.reason, /live URL/i)
  })

  it('marks unscrape leads as queued', () => {
    const health = deriveSiteHealth(queuedLead)
    assert.equal(health.id, 'queued')
    assert.equal(health.kind, 'pending')
  })
})

describe('filterSitesByHealth', () => {
  const sites = [liveHealthy, liveDegraded, failedDeploy, queuedLead]

  it('returns issues for degraded, failed, and queued sites', () => {
    const issues = filterSitesByHealth(sites, 'issues')
    assert.deepEqual(
      issues.map((site) => site.name),
      ['Oak Cafe', 'River Gym', 'Pending Shop']
    )
  })

  it('returns only healthy live sites for the healthy filter', () => {
    const healthy = filterSitesByHealth(sites, 'healthy')
    assert.deepEqual(
      healthy.map((site) => site.name),
      ['Harbor Dental']
    )
  })
})

describe('formatSiteTimestamp', () => {
  it('formats ISO timestamps into a readable date', () => {
    const formatted = formatSiteTimestamp('2026-12-20T15:04:00.000Z')
    assert.match(formatted, /Dec/)
    assert.match(formatted, /2026/)
  })

  it('returns a dash for missing timestamps', () => {
    assert.equal(formatSiteTimestamp(''), '-')
    assert.equal(formatSiteTimestamp(null), '-')
  })
})

describe('run failure details', () => {
  it('summarizes a failed workflow without dumping a stack trace', () => {
    const summary = summarizeRunFailure({
      status: 'completed',
      conclusion: 'failure',
      name: 'Scrape + deploy dentist in austin',
    })
    assert.match(summary, /failed/i)
    assert.doesNotMatch(summary, /at\s+\S+\s+\(/)
  })

  it('labels cancelled, timed out, queued, and running states', () => {
    assert.match(summarizeRunFailure({ status: 'completed', conclusion: 'cancelled' }), /cancel/i)
    assert.match(summarizeRunFailure({ status: 'completed', conclusion: 'timed_out' }), /timed out/i)
    assert.match(summarizeRunFailure({ status: 'queued', conclusion: null }), /queued/i)
    assert.match(summarizeRunFailure({ status: 'in_progress', conclusion: null }), /running/i)
  })

  it('strips secrets and stack frames from failure text', () => {
    const details = formatFailureDetails(
      'Deploy failed: HTTP 500\n    at buildSite (/var/task/index.js:10:3)\nGITHUB_TOKEN=ghp_secretvalue\npassword=hunter2'
    )
    assert.match(details, /HTTP 500/)
    assert.doesNotMatch(details, /ghp_secretvalue/)
    assert.doesNotMatch(details, /hunter2/)
    assert.doesNotMatch(details, /\/var\/task/)
  })

  it('filters runs by failed and healthy conclusions', () => {
    const runs = [
      { id: 1, status: 'completed', conclusion: 'success' },
      { id: 2, status: 'completed', conclusion: 'failure' },
      { id: 3, status: 'in_progress', conclusion: null },
    ]
    assert.deepEqual(
      filterRunsByStatus(runs, 'failed').map((run) => run.id),
      [2]
    )
    assert.deepEqual(
      filterRunsByStatus(runs, 'healthy').map((run) => run.id),
      [1]
    )
    assert.equal(filterRunsByStatus(runs, 'all').length, 3)
  })
})
