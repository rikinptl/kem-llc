const TOPIC_RE = /^[a-z0-9][a-z0-9-]{0,62}$/
const SOURCE_RE = /^[a-z0-9][a-z0-9/_-]{0,78}$/
const TIMELINE_RE = /^[a-z0-9][a-z0-9-]{0,38}$/

const STATIC_TOPICS = [
  { id: 'shantam-labs', label: 'Shantam Labs' },
  { id: 'bidbeacon', label: 'BidBeacon' },
  { id: 'scoped-project', label: 'Scoped project' },
  { id: 'automation', label: 'Automation' },
  { id: 'infra', label: 'Infrastructure' },
  { id: 'dev', label: 'Development' },
  { id: 'discovery', label: 'Discovery call' },
  { id: 'infrastructure-review', label: 'Infrastructure review' },
]

const TIMELINE_LABELS = {
  sprint: '2 to 4 weeks',
  quarter: '1 quarter',
  retainer: 'Ongoing',
}

const CATALOG_TOPICS = [
  { id: 'managed-it', label: 'Managed IT & Support' },
  { id: 'cloud-infra', label: 'Cloud & Infrastructure' },
  { id: 'security', label: 'Cybersecurity & Compliance' },
  { id: 'devops', label: 'DevOps & Automation' },
  { id: 'development', label: 'Custom Development' },
  { id: 'data-backup', label: 'Data, Backup & Recovery' },
  { id: 'productivity', label: 'Productivity & Collaboration' },
  { id: 'ai-agents', label: 'AI Agents & Copilots' },
  { id: 'ai-solutions', label: 'AI Solutions & Platforms' },
  { id: 'ai-automation', label: 'AI Workflow Automation' },
  { id: 'digital', label: 'Digital Presence & Growth' },
  { id: 'cloud-hybrid', label: 'Cloud & Hybrid Architecture' },
  { id: 'network-edge', label: 'Network & Edge' },
  { id: 'compute-storage', label: 'Compute, Storage & Virtualization' },
  { id: 'containers-platform', label: 'Containers & Platform Engineering' },
  { id: 'observability-sre', label: 'Observability & Reliability' },
  { id: 'backup-dr', label: 'Backup, DR & Business Continuity' },
  { id: 'infra-security', label: 'Infrastructure Security' },
]

export const CONTACT_TOPICS = [...STATIC_TOPICS, ...CATALOG_TOPICS]

const TOPIC_LABELS = new Map(CONTACT_TOPICS.map((topic) => [topic.id, topic.label]))

export function sanitizeTopic(value) {
  const topic = String(value ?? '')
    .trim()
    .toLowerCase()
  return TOPIC_RE.test(topic) ? topic : ''
}

export function sanitizeSource(value) {
  const source = String(value ?? '')
    .trim()
    .toLowerCase()
  return SOURCE_RE.test(source) ? source : ''
}

export function sanitizeTimeline(value) {
  const timeline = String(value ?? '')
    .trim()
    .toLowerCase()
  return TIMELINE_RE.test(timeline) ? timeline : ''
}

export function topicLabel(topicId) {
  if (!topicId) return ''
  return TOPIC_LABELS.get(topicId) || topicId.replace(/-/g, ' ')
}

export function timelineLabel(timelineId) {
  if (!timelineId) return ''
  return TIMELINE_LABELS[timelineId] || timelineId.replace(/-/g, ' ')
}

export function sourceLabel(source) {
  if (!source) return ''
  return source.replace(/[-_/]+/g, ' ')
}

export function buildContactHref({ topic, source, timeline } = {}) {
  const params = new URLSearchParams()
  const safeTopic = sanitizeTopic(topic)
  const safeSource = sanitizeSource(source)
  const safeTimeline = sanitizeTimeline(timeline)
  if (safeTopic) params.set('topic', safeTopic)
  if (safeSource) params.set('source', safeSource)
  if (safeTimeline) params.set('timeline', safeTimeline)
  const query = params.toString()
  return query ? `/contact?${query}` : '/contact'
}

export function parseContactSearch(search) {
  const params = new URLSearchParams(typeof search === 'string' ? search : '')
  return {
    topic: sanitizeTopic(params.get('topic') || params.get('service') || params.get('pillar')),
    source: sanitizeSource(params.get('source')),
    timeline: sanitizeTimeline(params.get('timeline')),
  }
}

export function contextPrefillMessage({ topic, source, timeline } = {}) {
  const parts = []
  if (topic) parts.push(`I am interested in ${topicLabel(topic)}.`)
  if (timeline) parts.push(`Timeline in mind: ${timelineLabel(timeline)}.`)
  if (source) parts.push(`Coming from the ${sourceLabel(source)} page.`)
  return parts.join(' ')
}

export function hasContactContext(context) {
  return Boolean(context?.topic || context?.source || context?.timeline)
}
