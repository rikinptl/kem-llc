# KEM LLC - Landing Page

A minimalist, high-end landing page for KEM, an IT automation company, built with React and Tailwind CSS.

## Design Philosophy

- **Swiss International Typographic Style**: Clean, objective, sans-serif design
- **Color Palette**: Deep Midnight Blue (#001F3F), Slate Silver (#708090), Stark White (#FFFFFF)
- **Typography**: Inter font family with tight tracking and generous spacing

## Features

- Responsive design with mobile-first approach
- Smooth scroll behavior
- Fade-in animations for text blocks
- Micro-interactions on hover states
- Mathematical grid system (8px/12px base)
- Generous section padding (100px+)
- Automatic logo background removal using Canvas API
- Filterable case studies by service pillar, with contact CTAs that carry topic and source

## Getting Started

### Frontend Setup

1. **Install Dependencies**

```bash
npm install
```

2. **Start Development Server**

```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

### Backend Setup (Contact Form)

The contact form requires a backend server to send emails.

1. **Navigate to Server Directory**

```bash
cd server
npm install
```

2. **Configure Gmail App Password**

   - Enable 2-Step Verification on your Google Account
   - Go to [App Passwords](https://myaccount.google.com/apppasswords)
   - Generate a new App Password for "Mail"
   - Copy the 16-character password

3. **Create Environment File**

   Create a `.env` file in the `server` directory:

```bash
GMAIL_USER=kem.sales.us@gmail.com
GMAIL_APP_PASSWORD=your_16_character_app_password_here
PORT=3001
```

4. **Start Backend Server**

```bash
npm start
```

The backend will run on `http://localhost:3001`

### Running Both Servers

Open two terminal windows:

**Terminal 1 - Frontend:**
```bash
npm run dev
```

**Terminal 2 - Backend:**
```bash
cd server
npm start
```

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

### Tests

```bash
npm test
```

## Client Project Status Portal

After sign-in, `/portal` shows a client project dashboard. Admins use `/portal/admin` for CRM, projects, and invites.

| URL | Destination |
|-----|-------------|
| `/login` | Google or email sign-in |
| `/portal` | Client project dashboard |
| `/portal/admin` | Admin CRM overview |
| `/portal/admin/clients` | Client and company records |
| `/portal/admin/projects` | Projects, milestones, and updates |
| `/portal/admin/invites` | One-time invite links |
| `/portal/invite/:inviteId` | Invite landing path |
| `/owner`, `/sales`, `/portal/owner`, `/portal/sales` | Redirect to `/portal` |

Any account with a verified email can sign in. Clients only see projects whose `clientEmails` include their address. If the account is not on a project, the portal shows an empty state.

See `docs/portal-data-model.md` for the Firestore model and the later Supabase mapping.

### Admin emails

Admin access is fail-closed. The UI asks `GET /api/portal/session` for the signed-in role. The server checks the Firebase ID token, requires a verified email, and grants admin only when the address is listed in `OWNER_EMAILS`. Firestore rules grant admin read/write only to those same verified emails:

- `kem.sales.us@gmail.com`
- `rikinpatel03@gmail.com`

If you change owner emails in Vercel `OWNER_EMAILS`, update `firestore.rules` to match, then redeploy the rules. Keep owner, colleague, and allow-list emails on the server. Do not set `VITE_OWNER_EMAILS`, `VITE_ALLOWED_EMAILS`, or `VITE_COLLEAGUE_EMAILS`. A later change can move admin identity to `portal_admins/{email}` or a custom claim.

### Data layer (KAN-16 ready)

UI code talks to `src/lib/portalData.js`, not to Firestore directly. The current adapter is `src/lib/providers/firestorePortalProvider.js`. A later Firebase to Supabase migration can swap that provider without rewriting the portal screens.

`portalData` normalizes writes: lowercase and dedupe `clientEmails`, clamp `progress` to 0..100, and validate status enums and http(s) URLs. CRM notes stay on `crm_clients` and are never written to project documents.

### Site Ops: deploy Firestore rules

Clients cannot read another client's project, CRM records, or invites, and they cannot write. Rules require a signed-in user with a verified email.

1. Enable Cloud Firestore on the Firebase project if it is not already enabled.
2. Enable Email/Password in Firebase Authentication if clients will use email sign-up.
3. Review `firestore.rules` at the repository root.
4. Deploy rules from a machine with Firebase or gcloud auth:

```bash
./scripts/firebase-gcp.sh deploy-rules
```

Or:

```bash
npx -y firebase-tools@latest deploy --only firestore:rules --project kem-llc-web
```

5. Confirm the production and preview sites have the `VITE_FIREBASE_*` variables.
6. Sign in as an admin at `/portal/admin`, create a CRM client, create a project, and invite the client email.
7. Copy the one-time `/portal/invite/...` link. Email sending is not enabled in this release. The invite URL does not grant access by itself. It only routes the visitor to sign in. Project access still requires the signed-in verified email to be in `clientEmails`.
8. Sign in as that client and confirm only the assigned project is visible.

Optional QA data, not run automatically. Use `FIREBASE_SERVICE_ACCOUNT_JSON` for the `kem-llc-web` Firebase Admin key. Do not use the Sheets `GOOGLE_SERVICE_ACCOUNT_JSON`. Client emails and password must be supplied; there are no `@example.com` defaults.

```bash
FIREBASE_SERVICE_ACCOUNT_JSON='...' \
PORTAL_TEST_CLIENT_A_EMAIL='qa-client-a@your-test-inbox.example' \
PORTAL_TEST_CLIENT_B_EMAIL='qa-client-b@your-test-inbox.example' \
PORTAL_TEST_PASSWORD='...' \
npm run portal:seed-test

# Dry run is the default. Pass --confirm to delete.
FIREBASE_SERVICE_ACCOUNT_JSON='...' npm run portal:cleanup-test
FIREBASE_SERVICE_ACCOUNT_JSON='...' npm run portal:cleanup-test -- --confirm
```

The seed script creates or updates the two client Auth accounts with verified emails so QA can sign in. It does not create an admin Auth account and does not change `firestore.rules`. Admin testing requires deliberately adding a real test inbox to both `firestore.rules` and `OWNER_EMAILS`.

If Firestore is missing or rules deny access, the portal shows a setup notice instead of crashing.

## Project Structure

```
kem-llc/
├── public/                 Static assets, favicons, sitemap
├── src/
│   ├── components/         Shared UI, case studies, portal views
│   ├── data/               Solutions, infrastructure, and case study content
│   ├── lib/                Portal data, contact context, SEO helpers
│   ├── pages/              Public routes, including /case-studies and /portal
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── api/                    Vercel serverless routes
├── server/                 Contact, portal access, and security helpers
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
└── postcss.config.js
```
