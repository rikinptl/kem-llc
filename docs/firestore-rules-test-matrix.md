# Firestore rules test matrix

Admin identity is a verified email in the existing `firestore.rules` allow-list. Client identity is a verified email. Unverified tokens are denied.

| Actor | projects A | updates A | projects B | crm_clients | invites | write project | write CRM |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Unauthenticated | deny | deny | deny | deny | deny | deny | deny |
| Signed in, unverified email | deny | deny | deny | deny | deny | deny | deny |
| Client A (`clientEmails` on A only) | allow read | allow read | deny | deny | deny | deny | deny |
| Client B (`clientEmails` on B only) | deny | deny | allow read | deny | deny | deny | deny |
| Stranger with verified email | deny | deny | deny | deny | deny | deny | deny |
| Admin email in rules | allow | allow | allow | allow | allow | allow | allow |

`projects/{id}/documents` and `projects/{id}/messages` deny all access in this phase.

Run emulator tests:

```bash
npm install
npx firebase emulators:exec --only firestore --project kem-llc-web "node --test tests/firestore-rules.test.mjs"
```

`npm test` always checks the rules source. Emulator cases run when `FIRESTORE_EMULATOR_HOST` is set.
