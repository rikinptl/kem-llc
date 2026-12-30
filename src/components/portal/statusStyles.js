export const STATUS_STYLES = {
  Discovery: 'bg-slate-100 text-slate-700',
  'In Progress': 'bg-kem-accent-soft text-kem-accent',
  'In Review': 'bg-amber-50 text-amber-800',
  Launched: 'bg-emerald-50 text-emerald-800',
  'On Hold': 'bg-stone-200 text-stone-700',
}

export const CRM_STATUS_STYLES = {
  lead: 'bg-slate-100 text-slate-700',
  onboarding: 'bg-kem-accent-soft text-kem-accent',
  active: 'bg-emerald-50 text-emerald-800',
  completed: 'bg-stone-200 text-stone-700',
}

export const CATEGORY_STYLES = {
  Feature: 'bg-kem-accent-soft text-kem-accent',
  Design: 'bg-violet-50 text-violet-800',
  Fix: 'bg-rose-50 text-rose-800',
  Milestone: 'bg-emerald-50 text-emerald-800',
  Note: 'bg-slate-100 text-slate-700',
}

export const MILESTONE_LABELS = {
  done: 'Done',
  in_progress: 'In progress',
  upcoming: 'Upcoming',
}

export function formatPortalDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
