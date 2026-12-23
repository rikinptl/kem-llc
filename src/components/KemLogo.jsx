import React from 'react'

const LOGO_SRC = {
  dark: '/kem-logo.png',
  light: '/kem-logo-light.png',
}

export default function KemLogo({
  variant = 'dark',
  className = 'h-7 w-auto',
  alt = 'KEM LLC',
}) {
  const src = variant === 'light' ? LOGO_SRC.light : LOGO_SRC.dark

  return (
    <img
      src={src}
      alt={alt}
      width={1368}
      height={520}
      decoding="async"
      className={`shrink-0 object-contain object-left ${className}`}
    />
  )
}
