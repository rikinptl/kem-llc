export function getLoginDestination(access) {
  if (access?.isOwner) return '/portal/owner'
  if (access?.isSales) return '/portal/sales'
  return '/portal'
}
