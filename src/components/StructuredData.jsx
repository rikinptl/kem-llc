import { useEffect } from 'react'

/**
 * Injects a JSON-LD script into document.head.
 * Kept separate from RouteMetadata so SEO title/canonical work can land independently.
 */
export default function StructuredData({ id, data }) {
  useEffect(() => {
    if (!id || !data) return undefined

    let script = document.getElementById(id)
    if (!script) {
      script = document.createElement('script')
      script.id = id
      script.type = 'application/ld+json'
      document.head.appendChild(script)
    }
    script.textContent = JSON.stringify(data)

    return () => {
      const existing = document.getElementById(id)
      if (existing) existing.remove()
    }
  }, [id, data])

  return null
}
