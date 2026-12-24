import React, { useRef } from 'react'

const CaseStudyFilters = ({ filters, activeId, onChange }) => {
  const listRef = useRef(null)

  const moveFocus = (currentIndex, direction) => {
    const nextIndex = (currentIndex + direction + filters.length) % filters.length
    const next = filters[nextIndex]
    onChange(next.id)
    const buttons = listRef.current?.querySelectorAll('[role="tab"]')
    buttons?.[nextIndex]?.focus()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Filter case studies by service pillar"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      {filters.map((filter, index) => {
        const selected = filter.id === activeId
        return (
          <button
            key={filter.id}
            type="button"
            role="tab"
            id={`case-study-tab-${filter.id}`}
            aria-selected={selected}
            aria-controls="case-study-panel"
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(filter.id)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                event.preventDefault()
                moveFocus(index, 1)
              } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                event.preventDefault()
                moveFocus(index, -1)
              } else if (event.key === 'Home') {
                event.preventDefault()
                onChange(filters[0].id)
                listRef.current?.querySelector('[role="tab"]')?.focus()
              } else if (event.key === 'End') {
                event.preventDefault()
                onChange(filters[filters.length - 1].id)
                const buttons = listRef.current?.querySelectorAll('[role="tab"]')
                buttons?.[buttons.length - 1]?.focus()
              }
            }}
            className={
              selected
                ? 'rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white'
                : 'rounded-full border border-slate-900/15 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-kem-sky'
            }
          >
            {filter.label}
          </button>
        )
      })}
    </div>
  )
}

export default CaseStudyFilters
