/**
 * Extension point for later portal email.
 * This PR does not send mail. SMTP is not configured for portal invites.
 *
 * When this is built later it must:
 * - verify the admin Firebase token server-side
 * - look up recipients from Firestore with the Admin SDK
 * - never accept a recipient list from the browser
 * - rate-limit the route
 * - escape HTML in every template field
 */

export function portalEmailNotConfigured() {
  return {
    ok: false,
    status: 501,
    error: 'Portal email is not configured.',
  }
}

export async function sendPortalInviteEmail() {
  return portalEmailNotConfigured()
}

export async function sendPortalUpdateEmail() {
  return portalEmailNotConfigured()
}
