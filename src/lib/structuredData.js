import { getCaseStudy } from '../data/caseStudies.js'

export const SITE_ORIGIN = 'https://kemtrade.us'
export const PUBLIC_EMAIL = 'kem.sales.us@gmail.com'
export const ORGANIZATION_LOGO = 'https://kemtrade.us/kem-icon-512.png'

export const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'KEM LLC',
  url: SITE_ORIGIN,
  email: PUBLIC_EMAIL,
  logo: ORGANIZATION_LOGO,
  brand: [
    {
      '@type': 'Brand',
      name: 'Shantam Labs',
      url: 'https://shantamlabs.us',
    },
    {
      '@type': 'Brand',
      name: 'BidBeacon',
      url: 'https://bidbeacon.us',
    },
  ],
}

export const SERVICES_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      '@id': 'https://kemtrade.us/services#shantam-labs',
      name: 'Shantam Labs',
      url: 'https://shantamlabs.us',
      serviceType: 'AI workflows for local businesses',
      description:
        'Shantam Labs, a brand of KEM LLC, builds done-for-you AI workflows for local businesses, including missed-call text back, bookings, review replies, quotes, and invoice reminders, with human approval before important steps go out.',
      provider: {
        '@type': 'Organization',
        name: 'KEM LLC',
        url: SITE_ORIGIN,
      },
      areaServed: 'US',
    },
    {
      '@type': 'Service',
      '@id': 'https://kemtrade.us/services#bidbeacon',
      name: 'BidBeacon',
      url: 'https://bidbeacon.us',
      serviceType: 'Federal contract discovery software',
      description:
        'BidBeacon is an independent KEM LLC product that helps everyday small businesses find and review federal contract opportunities. It is not affiliated with or endorsed by SAM.gov, GSA, or any U.S. government agency.',
      provider: {
        '@type': 'Organization',
        name: 'KEM LLC',
        url: SITE_ORIGIN,
      },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': 'https://bidbeacon.us/#software',
      name: 'BidBeacon',
      url: 'https://bidbeacon.us',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description:
        'BidBeacon helps everyday small businesses search SAM.gov listings and review solicitation details in plain English. BidBeacon is not affiliated with or endorsed by SAM.gov, GSA, or any U.S. government agency.',
      publisher: {
        '@type': 'Organization',
        name: 'KEM LLC',
        url: SITE_ORIGIN,
      },
    },
  ],
}

export const WEBSITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'KEM LLC',
  url: SITE_ORIGIN,
  publisher: {
    '@type': 'Organization',
    name: 'KEM LLC',
    url: SITE_ORIGIN,
    logo: ORGANIZATION_LOGO,
  },
}

const PAGE_NAMES = {
  '/': 'Home',
  '/services': 'Services & Products',
  '/solutions': 'Solutions',
  '/infrastructure': 'Infrastructure',
  '/case-studies': 'Case Studies',
  '/contact': 'Contact',
}

function crumb(name, path, position) {
  return {
    '@type': 'ListItem',
    position,
    name,
    item: path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`,
  }
}

export function breadcrumbJsonLd(pathname) {
  const path = pathname && pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname || '/'
  if (
    path === '/login' ||
    path === '/portal' ||
    path.startsWith('/portal/') ||
    path === '/owner' ||
    path === '/sales'
  ) {
    return null
  }

  const items = [crumb('Home', '/', 1)]
  if (path === '/') {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items,
    }
  }

  const caseMatch = path.match(/^\/case-studies\/([^/]+)$/)
  if (caseMatch) {
    items.push(crumb('Case Studies', '/case-studies', 2))
    const study = getCaseStudy(caseMatch[1])
    items.push(crumb(study?.title || 'Case study', path, 3))
  } else if (PAGE_NAMES[path]) {
    items.push(crumb(PAGE_NAMES[path], path, 2))
  } else {
    return null
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  }
}
