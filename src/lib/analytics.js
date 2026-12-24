const PII_KEYS = new Set([
  'name',
  'email',
  'phone',
  'company',
  'message',
  'companywebsite',
  'website',
  'token',
  'turnstiletoken',
])

function getWindow() {
  return typeof window === 'undefined' ? null : window
}

function sanitizeProps(props) {
  if (!props || typeof props !== 'object') return {}
  const clean = {}
  for (const [key, value] of Object.entries(props)) {
    if (PII_KEYS.has(String(key).toLowerCase())) continue
    if (value == null) continue
    const type = typeof value
    if (type === 'string' || type === 'number' || type === 'boolean') {
      clean[key] = value
    }
  }
  return clean
}

function currentPath(win) {
  try {
    return win.location?.pathname || ''
  } catch {
    return ''
  }
}

/**
 * Lightweight conversion tracker.
 * Dispatches `kem:track` and forwards to gtag, dataLayer, PostHog, or Vercel Analytics when present.
 * No-ops when none of those collectors are loaded. Never sends PII.
 */
export function trackEvent(name, props = {}) {
  const win = getWindow()
  if (!win || !name) return

  const payload = {
    ...sanitizeProps(props),
    source_path: props.source_path || currentPath(win),
  }

  try {
    win.dispatchEvent(new CustomEvent('kem:track', { detail: { name, props: payload } }))
  } catch {
    // Ignore environments without CustomEvent.
  }

  try {
    if (typeof win.gtag === 'function') {
      win.gtag('event', name, payload)
    }
  } catch {
    // Collector failures must never break the UI.
  }

  try {
    if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({ event: name, ...payload })
    }
  } catch {
    // Ignore dataLayer write failures.
  }

  try {
    if (win.posthog && typeof win.posthog.capture === 'function') {
      win.posthog.capture(name, payload)
    }
  } catch {
    // Ignore PostHog failures.
  }

  try {
    if (typeof win.va === 'function') {
      win.va('event', { name, ...payload })
    } else if (win.va && typeof win.va.track === 'function') {
      win.va.track(name, payload)
    }
  } catch {
    // Ignore Vercel Analytics failures.
  }
}

export function outboundDestination(href) {
  try {
    const url = new URL(href, 'https://kemtrade.us')
    const host = url.hostname.replace(/^www\./, '')
    if (host === 'shantamlabs.us') return 'shantam_labs'
    if (host === 'bidbeacon.us') return 'bidbeacon'
    return ''
  } catch {
    return ''
  }
}

export function trackOutboundClick({ href, ctaLabel, sourcePath } = {}) {
  const destination = outboundDestination(href)
  if (!destination) return
  trackEvent('outbound_click', {
    destination,
    href,
    cta_label: String(ctaLabel || '').trim().slice(0, 120),
    source_path: sourcePath,
  })
}

export function installOutboundTracking() {
  const win = getWindow()
  if (!win || win.__kemOutboundTracking) return () => {}
  win.__kemOutboundTracking = true

  const onClick = (event) => {
    const anchor = event.target?.closest?.('a[href]')
    if (!anchor) return
    const href = anchor.getAttribute('href') || ''
    if (!outboundDestination(href)) return
    trackOutboundClick({
      href: anchor.href || href,
      ctaLabel: (anchor.getAttribute('data-cta-label') || anchor.textContent || '').replace(/\s+/g, ' ').trim(),
      sourcePath: currentPath(win),
    })
  }

  win.document.addEventListener('click', onClick, true)
  return () => {
    win.document.removeEventListener('click', onClick, true)
    win.__kemOutboundTracking = false
  }
}
