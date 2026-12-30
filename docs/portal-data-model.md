# Portal data model

Phase 1 stores portal data in Cloud Firestore on project `kem-llc-web`. A later move to Supabase should swap only the provider behind `src/lib/portalData.js`. UI components must not import Firestore.

IDs are plain strings. Fields stay flat so each collection maps 1:1 to a Postgres table.

## Collections

### `crm_clients/{clientId}`

Admin-only. Never copy `notes` or CRM `status` onto a project document.

| Field | Type | Notes |
| --- | --- | --- |
| `companyName` | string | Company name |
| `contacts` | array | `{ name, email, phone }` |
| `status` | string | `lead`, `onboarding`, `active`, `completed` |
| `notes` | string | Internal notes |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |
| `isTestData` | bool | Optional. Seed and cleanup scripts only |

### `projects/{projectId}`

Existing project status fields stay in place.

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | |
| `clientName` | string | Display name for the client organization |
| `clientId` | string | Optional link to `crm_clients` |
| `clientEmails` | string[] | Access list. Lowercased verified emails |
| `status` | string | `Discovery`, `In Progress`, `In Review`, `Launched`, `On Hold` |
| `stage` | string | Current phase |
| `progress` | number | 0 to 100 |
| `summary` | string | |
| `targetDate` | string | |
| `deliverables` | array | `{ label, url }` |
| `milestones` | array | `{ id, title, status, dueDate }`, max 40 |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |
| `isTestData` | bool | Optional |

Milestone `status` is `done`, `in_progress`, or `upcoming`. `dueDate` is a short string, max 40 characters.

### `projects/{projectId}/updates/{updateId}`

Team-posted timeline. Newest first.

| Field | Type |
| --- | --- |
| `title` | string |
| `category` | `Feature`, `Design`, `Fix`, `Milestone`, `Note` |
| `summary` | string |
| `linkUrl` | string |
| `authorName` | string |
| `createdAt` | timestamp |

### `invites/{inviteId}`

Admin-only. Invite links are one-time and always use a `/portal/invite/{inviteId}` path.

| Field | Type | Notes |
| --- | --- | --- |
| `email` | string | Lowercased |
| `clientId` | string | CRM client |
| `projectIds` | string[] | Projects that receive the email on `clientEmails` |
| `status` | string | `pending`, `accepted`, `revoked`, `expired` |
| `expiresAt` | string | ISO timestamp |
| `invitePath` | string | `/portal/invite/{inviteId}` |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |

Access itself comes from `projects.clientEmails`. A stranger who signs in sees no projects.

### Reserved, not built in this PR

- `projects/{projectId}/documents/{documentId}` metadata only
- `projects/{projectId}/messages/{messageId}` comment threads

Rules deny all reads and writes on those paths.

## Access rules

- Admin UI role comes from `GET /api/portal/session` and `OWNER_EMAILS`. Missing `OWNER_EMAILS` fails closed.
- Firestore admin identity is still the two emails already listed in `firestore.rules`. Do not put those emails in the JS bundle.
- Later: move admin identity to a `portal_admins/{email}` document or a custom claim, then remove the hardcoded rule list.
- Clients need `email_verified == true`.
- Clients can read a project and its updates only when their verified email is in `clientEmails`.
- Clients cannot write projects, updates, CRM records, or invites.
- `crm_clients` and `invites` are admin-only.

## Supabase mapping

| Firestore | Postgres |
| --- | --- |
| `crm_clients/{clientId}` | `crm_clients` |
| `crm_clients.contacts[]` | `crm_client_contacts` (`client_id`, `name`, `email`, `phone`) |
| `projects/{projectId}` | `projects` |
| `projects.clientEmails[]` | `project_clients` (`project_id`, `email`) |
| `projects.milestones[]` | `project_milestones` (`project_id`, `id`, `title`, `status`, `due_date`) |
| `projects.deliverables[]` | `project_deliverables` (`project_id`, `label`, `url`) |
| `projects/{id}/updates/{updateId}` | `project_updates` |
| `invites/{inviteId}` | `invites` |
| `invites.projectIds[]` | `invite_projects` (`invite_id`, `project_id`) |
| `users/{uid}` | `portal_users` |
| later `portal_admins/{email}` | `portal_admins` |
| later `projects/{id}/documents` | `project_documents` |
| later `projects/{id}/messages` | `project_messages` |

`clientEmails` becomes the `project_clients` join table. Row Level Security should allow a client to select a project only when their verified email is in `project_clients`.

## Data layer

- UI calls `src/lib/portalData.js`.
- Firestore adapter: `src/lib/providers/firestorePortalProvider.js`.
- Loader: `src/lib/loadPortalData.js` (lazy, so Firebase stays off public routes).
- Email sending is not implemented. `server/lib/portalNotify.js` is the later server-side extension point.

## Test data

Do not run these against production unless Site Ops intends to.

```bash
# Requires GOOGLE_SERVICE_ACCOUNT_JSON and optional QA emails
node scripts/seed-portal-test-data.mjs
node scripts/cleanup-portal-test-data.mjs
```

Seed writes `isTestData: true`. Cleanup deletes only documents with that flag.
