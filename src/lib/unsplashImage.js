const UNSPLASH_HOST = 'https://images.unsplash.com/'

export const CASE_STUDY_IMAGE_WIDTHS = [480, 768, 1200, 1600]

export function unsplashImageUrl(photoId, width = 1200) {
  const id = String(photoId || '')
    .trim()
    .replace(/^\/+/, '')
  const safeWidth = Number.isFinite(Number(width)) ? Math.max(1, Math.round(Number(width))) : 1200
  return `${UNSPLASH_HOST}${id}?auto=format&fit=crop&w=${safeWidth}&q=75`
}

export function unsplashSrcSet(photoId, widths = CASE_STUDY_IMAGE_WIDTHS) {
  return widths.map((width) => `${unsplashImageUrl(photoId, width)} ${width}w`).join(', ')
}
