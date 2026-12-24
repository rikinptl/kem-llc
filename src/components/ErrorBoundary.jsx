import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Uncaught render error', error, info)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex min-h-screen items-center bg-white text-kem-ink">
        <div className="mx-auto w-full max-w-[1440px] px-6 py-20 lg:px-10">
          <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-kem-accent">Something went wrong</p>
          <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.2rem,5vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.03em]">
            This page could not be loaded.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-kem-muted">
            A render error stopped the page. Reload to try again, or return home.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-full bg-kem-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_32px_-12px_rgb(30_86_232/0.5)] hover:bg-[#163bb4]"
            >
              Reload
            </button>
            <a
              href="/"
              className="inline-flex items-center rounded-full border border-slate-900/15 px-6 py-3 text-sm font-semibold text-kem-ink hover:bg-kem-sky"
            >
              Home
            </a>
          </div>
        </div>
      </div>
    )
  }
}
