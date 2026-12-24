import React from 'react'
import { unsplashImageUrl, unsplashSrcSet } from '../../lib/unsplashImage'

const CaseStudyImage = ({
  photoId,
  alt,
  className = '',
  sizes,
  width,
  height,
  loading = 'lazy',
  fetchPriority,
}) => (
  <img
    src={unsplashImageUrl(photoId, Math.min(width || 1200, 1200))}
    srcSet={unsplashSrcSet(photoId)}
    sizes={sizes}
    alt={alt}
    width={width}
    height={height}
    loading={loading}
    decoding="async"
    fetchPriority={fetchPriority}
    className={className}
  />
)

export default CaseStudyImage
