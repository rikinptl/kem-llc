import React from 'react'

export default function Field({ id, label, children }) {
  return (
    <div className="block min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
        {label}
      </label>
      {children}
    </div>
  )
}
