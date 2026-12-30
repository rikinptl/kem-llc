import { getCaseStudy } from '../data/caseStudies.js'

export const SITE_ORIGIN = 'https://kemtrade.us'
export const DEFAULT_ROBOTS = 'index, follow'
export const NOINDEX_ROBOTS = 'noindex, nofollow'

const PUBLIC_ROUTES = {
  '/': {
    title: 'KEM LLC | Intelligence, Uncomplicated',
    description:
      'Automation, infrastructure, and software for teams that ship. Honest scoping, systems you can run, and handoff to the people who own the work.',
  },
  '/services': {
    title: 'Services & Products | KEM LLC',
    description:
      'KEM LLC brands and products for local businesses: AI workflows that keep customer conversations moving, and a simpler way to find and bid on federal contracts.',
  },
  '/solutions': {
    title: 'Solutions | KEM LLC',
    description:
      'Full-service IT plus AI: agents, copilots, RAG, automation, cloud, security, development, data, collaboration, and digital growth.',
  },
  '/infrastructure': {
    title: 'Infrastructure | KEM LLC',
    description:
      'Cloud, network, compute, containers, observability, backup, and security, designed, migrated, and operated as one coherent stack.',
  },
  '/case-studies': {
    title: 'Case Studies | KEM LLC',
    description:
      'Real workarounds and innovations from client engagements. Anonymized, but the problems and fixes are genuine.',
  },
  '/contact': {
    title: 'Contact | KEM LLC',
    description:
      'Book a call, send a note, or ring KEM LLC. We respond within one business day.',
  },
}

const PORTAL_ROUTES = {
  '/login': {
    title: 'Sign in | KEM LLC',
    description: 'Sign in to the KEM LLC portal.',
  },
  '/portal': {
    title: 'Portal | KEM LLC',
    description: 'KEM LLC client and team portal.',
  },
  '/portal/admin': {
    title: 'Admin CRM | KEM LLC',
    description: 'KEM LLC admin client records and project access.',
  },
  '/portal/admin/clients': {
    title: 'Clients | KEM LLC',
    description: 'KEM LLC admin client records.',
  },
  '/portal/admin/projects': {
    title: 'Projects | KEM LLC',
    description: 'KEM LLC admin project management.',
  },
  '/portal/admin/invites': {
    title: 'Invites | KEM LLC',
    description: 'KEM LLC admin client invites.',
  },
  '/owner': {
    title: 'Portal | KEM LLC',
    description: 'KEM LLC client and team portal.',
  },
  '/sales': {
    title: 'Portal | KEM LLC',
    description: 'KEM LLC client and team portal.',
  },
}

const NOT_FOUND_META = {
  title: 'Page not found | KEM LLC',
  description: 'This page does not exist. Return home or browse Services and Products.',
}

export function normalizePathname(pathname) {
  if (!pathname) return '/'
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1)
  }
  return pathname
}

export function canonicalUrl(pathname) {
  const path = normalizePathname(pathname)
  return path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`
}

function isPortalPath(pathname) {
  return (
    pathname === '/login' ||
    pathname === '/portal' ||
    pathname.startsWith('/portal/') ||
    pathname === '/owner' ||
    pathname === '/sales'
  )
}

function caseStudyMeta(pathname) {
  const match = pathname.match(/^\/case-studies\/([^/]+)$/)
  if (!match) return null
  const study = getCaseStudy(match[1])
  if (!study) {
    return {
      title: 'Case study | KEM LLC',
      description: PUBLIC_ROUTES['/case-studies'].description,
      robots: NOINDEX_ROBOTS,
      ogType: 'article',
      canonicalPath: pathname,
    }
  }
  return {
    title: `${study.title} | KEM LLC`,
    description: study.excerpt,
    robots: DEFAULT_ROBOTS,
    ogType: 'article',
    canonicalPath: pathname,
  }
}

export function getRouteMeta(pathname) {
  const path = normalizePathname(pathname)

  if (PUBLIC_ROUTES[path]) {
    return {
      ...PUBLIC_ROUTES[path],
      robots: DEFAULT_ROBOTS,
      ogType: 'website',
      canonicalPath: path,
    }
  }

  const studyMeta = caseStudyMeta(path)
  if (studyMeta) return studyMeta

  if (isPortalPath(path)) {
    const portal = PORTAL_ROUTES[path] || PORTAL_ROUTES['/portal']
    return {
      ...portal,
      robots: NOINDEX_ROBOTS,
      ogType: 'website',
      canonicalPath: path,
    }
  }

  return {
    ...NOT_FOUND_META,
    robots: NOINDEX_ROBOTS,
    ogType: 'website',
    canonicalPath: path,
  }
}

function upsertMeta(selector, attributes) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement(attributes.tag)
    document.head.appendChild(element)
  }
  Object.entries(attributes.attrs).forEach(([key, value]) => {
    element.setAttribute(key, value)
  })
  return element
}

export function applyRouteMeta(pathname) {
  const meta = getRouteMeta(pathname)
  const url = canonicalUrl(meta.canonicalPath)

  document.title = meta.title

  upsertMeta('meta[name="description"]', {
    tag: 'meta',
    attrs: { name: 'description', content: meta.description },
  })
  upsertMeta('meta[name="robots"]', {
    tag: 'meta',
    attrs: { name: 'robots', content: meta.robots },
  })
  upsertMeta('link[rel="canonical"]', {
    tag: 'link',
    attrs: { rel: 'canonical', href: url },
  })
  upsertMeta('meta[property="og:title"]', {
    tag: 'meta',
    attrs: { property: 'og:title', content: meta.title },
  })
  upsertMeta('meta[property="og:description"]', {
    tag: 'meta',
    attrs: { property: 'og:description', content: meta.description },
  })
  upsertMeta('meta[property="og:url"]', {
    tag: 'meta',
    attrs: { property: 'og:url', content: url },
  })
  upsertMeta('meta[property="og:type"]', {
    tag: 'meta',
    attrs: { property: 'og:type', content: meta.ogType },
  })
}
