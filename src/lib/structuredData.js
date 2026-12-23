export const SITE_ORIGIN = 'https://kemtrade.us'
export const PUBLIC_EMAIL = 'kem.sales.us@gmail.com'

export const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'KEM LLC',
  url: SITE_ORIGIN,
  email: PUBLIC_EMAIL,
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
