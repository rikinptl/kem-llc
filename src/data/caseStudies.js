/**
 * Anonymized write-ups of the kinds of integration, infrastructure, and
 * automation problems KEM LLC takes on. Names and identifying details omitted.
 * Images: Unsplash (free to use).
 */
import { unsplashImageUrl } from '../lib/unsplashImage.js'

export const CASE_STUDY_PILLARS = [
  { id: 'devops', label: 'DevOps & Automation' },
  { id: 'cloud-infra', label: 'Cloud & Infrastructure' },
  { id: 'development', label: 'Custom Development' },
  { id: 'ai-automation', label: 'AI Workflow Automation' },
  { id: 'data-backup', label: 'Data, Backup & Recovery' },
  { id: 'security', label: 'Cybersecurity & Compliance' },
]

const PILLAR_LABELS = new Map(CASE_STUDY_PILLARS.map((pillar) => [pillar.id, pillar.label]))

export const CASE_STUDIES = [
  {
    slug: 'retail-inventory-rate-limit',
    title: 'Keeping store stock honest when the ERP throttles',
    excerpt:
      'A multi-location retailer needed online and in-store counts to stay aligned while a legacy ERP capped API traffic during busy weeks.',
    industry: 'Retail',
    pillar: 'devops',
    readTime: '5 min',
    photoId: 'photo-1441986300917-64674bd600d8',
    imageAlt: 'Retail store interior with clothing racks',
    stack: ['redis', 'nodedotjs', 'postgresql'],
    challenge:
      'Live inventory screens stalled whenever the ERP hit its request cap. Store staff and the web shop started working from different counts, and oversells became a recurring floor problem.',
    workaround:
      'During peak windows, Redis held the working stock ledger. A scheduled merge job wrote confirmed changes back to the ERP in small batches after the rate limit reset.',
    innovation:
      'Per-SKU rules decided whether the store or the web shop won a conflict. Floor staff could correct a count from a tablet without opening the ERP console.',
    outcome: [
      'Peak windows no longer depended on a live ERP call for every stock check.',
      'Store and web counts reconciled on a predictable batch cycle.',
      'Staff could fix a SKU on the floor without waiting on the ERP UI.',
    ],
  },
  {
    slug: 'finance-weekend-migration',
    title: 'Moving off a mainframe one product at a time',
    excerpt:
      'A regional credit union needed to leave a mainframe before license renewal, without a long member-facing outage or a single big-bang cutover.',
    industry: 'Finance',
    pillar: 'cloud-infra',
    readTime: '7 min',
    photoId: 'photo-1551288049-bebda4e38f71',
    imageAlt: 'Financial charts on a workstation display',
    stack: ['terraform', 'kubernetes', 'googlecloud', 'postgresql'],
    challenge:
      'A prior plan asked for a long maintenance window. Members and auditors both needed the core products to stay available while the new stack proved itself.',
    workaround:
      'The new cloud stack ran in shadow mode beside the mainframe. Each product line stayed on the legacy system until checksums matched and the rollback path was rehearsed.',
    innovation:
      'Terraform modules followed product boundaries, so mortgage traffic could move while cards stayed on the mainframe for another sprint.',
    outcome: [
      'Each product line moved only after parity checks and a rollback rehearsal.',
      'Member-facing services stayed available through the cutover window.',
      'The remaining legacy products kept a clear path for the next slice.',
    ],
  },
  {
    slug: 'logistics-offline-drivers',
    title: 'Field updates that survive dropped cell coverage',
    excerpt:
      'Fleet drivers lost signal on rural routes, and dispatch was working from stale ETAs. The mobile workflow had to treat disconnects as a normal condition.',
    industry: 'Logistics',
    pillar: 'development',
    readTime: '5 min',
    photoId: 'photo-1586528116311-ad8dd3c8310d',
    imageAlt: 'Warehouse aisle with pallet racking',
    stack: ['react', 'nodedotjs', 'mongodb'],
    challenge:
      'The mobile web app failed when coverage dropped. Drivers called dispatch on personal phones, which broke scan history and SLA tracking.',
    workaround:
      'A progressive web app queued scans and status updates in an IndexedDB outbox, then flushed them with backoff when signal returned.',
    innovation:
      'Stop order used conflict-free updates so two drivers editing the same route could not silently overwrite dispatch state.',
    outcome: [
      'Drivers could keep scanning when coverage dropped.',
      'Dispatch received a complete scan log after the device reconnected.',
      'Personal-phone workarounds were no longer the fallback for rural stops.',
    ],
  },
  {
    slug: 'saas-deploy-eight-minutes',
    title: 'A release path the team could actually trust',
    excerpt:
      'A B2B SaaS team shipped infrequently because the pipeline was brittle. The work was to rebuild the path from merge to production, not to buy a new platform.',
    industry: 'SaaS',
    pillar: 'devops',
    readTime: '6 min',
    photoId: 'photo-1558494949-ef010cbdcc31',
    imageAlt: 'Server racks in a data center aisle',
    stack: ['github', 'docker', 'kubernetes', 'prometheus', 'grafana'],
    challenge:
      'A single Jenkins job mixed tests, builds, and deploys. Flaky checks hid the real failure, and a hotfix made it hard to know which commit was in production.',
    workaround:
      'The pipeline split into unit, contract, and smoke stages with artifact promotion. Only green builds were tagged for deploy.',
    innovation:
      'Each pull request got an ephemeral preview namespace with seeded data, so QA could sign off before merge. Production deploy became a promote step, not a rebuild.',
    outcome: [
      'Release candidates moved through named stages instead of one opaque job.',
      'QA could review a preview environment before merge.',
      'Rollback used the last promoted artifact instead of a fresh rebuild.',
    ],
  },
  {
    slug: 'support-ai-triage',
    title: 'Support triage that hands off when confidence is low',
    excerpt:
      'Support queues grew faster than hiring. The team needed a first pass that cleared repeat questions and escalated with context, always with a human path.',
    industry: 'Technology',
    pillar: 'ai-automation',
    readTime: '5 min',
    photoId: 'photo-1677442136019-21780ecad995',
    imageAlt: 'Abstract visualization of connected systems',
    stack: ['python', 'react', 'postgresql', 'redis'],
    challenge:
      'Tier-1 tickets repeated answers already in the docs. Engineers were pulled into password resets and status checks.',
    workaround:
      'Retrieval over internal runbooks used a confidence threshold. Below that line, the assistant handed off with the transcript and suggested tags instead of guessing.',
    innovation:
      'A weekly review of flagged answers refreshed the retrieval index. Escalations were tagged by root cause so product fixes could follow the queue.',
    outcome: [
      'Repeat questions could be answered from the runbooks without an engineer.',
      'Low-confidence threads reached a person with the transcript attached.',
      'Escalation tags made recurring product issues easier to spot.',
    ],
  },
  {
    slug: 'backup-restore-drill',
    title: 'Restore drills that prove backups are usable',
    excerpt:
      'A growing operations team had nightly backups, but nobody had timed a restore. The work was to make recovery a rehearsed procedure instead of a hope.',
    industry: 'Operations',
    pillar: 'data-backup',
    readTime: '6 min',
    photoId: 'photo-1544197150-b99a580bb7a8',
    imageAlt: 'Network cables connected to a patch panel',
    stack: ['postgresql', 'terraform', 'googlecloud'],
    challenge:
      'Backups completed, but restore steps lived in tribal knowledge. A failed disk or a bad migration would have meant reconstructing the runbook under pressure.',
    workaround:
      'We documented restore targets, ran scheduled restore drills into an isolated environment, and recorded what actually came back.',
    innovation:
      'Each drill produced a short evidence pack: start time, restore point, checks performed, and the gaps that still needed an owner.',
    outcome: [
      'Restore steps lived in a runbook the on-call team could follow.',
      'Drills happened on a calendar instead of after an incident.',
      'Gaps found in rehearsal were assigned before the next drill.',
    ],
  },
  {
    slug: 'access-review-hardening',
    title: 'Access reviews that match how the team actually works',
    excerpt:
      'A services firm had shared logins, stale admin accounts, and no regular access review. The work was to tighten identity without blocking day-to-day delivery.',
    industry: 'Professional services',
    pillar: 'security',
    readTime: '5 min',
    photoId: 'photo-1563986768609-322da13575f3',
    imageAlt: 'Laptop showing a security lock screen',
    stack: ['googlecloud', 'terraform'],
    challenge:
      'People joined projects quickly, and access lingered after they rolled off. Shared credentials made it hard to tell who had changed a production setting.',
    workaround:
      'We inventoried accounts, moved people onto named identities with MFA, and set a recurring review for admin and vendor access.',
    innovation:
      'Joiner and leaver checklists tied access changes to the same project kickoff and wrap-up the delivery team already used.',
    outcome: [
      'Production changes mapped to named accounts instead of shared logins.',
      'Admin access was reviewed on a set cadence.',
      'Project wrap-up included removing access that was no longer needed.',
    ],
  },
]

for (const study of CASE_STUDIES) {
  study.image = unsplashImageUrl(study.photoId, 1200)
  study.pillarLabel = PILLAR_LABELS.get(study.pillar) || study.pillar
}

export function getCaseStudy(slug) {
  return CASE_STUDIES.find((study) => study.slug === slug)
}

export function getCaseStudyPillarLabel(pillarId) {
  if (!pillarId || pillarId === 'all') return 'All'
  return PILLAR_LABELS.get(pillarId) || ''
}

export function sanitizeCaseStudyPillar(value) {
  const pillar = String(value ?? '')
    .trim()
    .toLowerCase()
  if (!pillar || pillar === 'all') return 'all'
  return PILLAR_LABELS.has(pillar) ? pillar : 'all'
}

export function filterCaseStudies(pillar) {
  const safePillar = sanitizeCaseStudyPillar(pillar)
  if (safePillar === 'all') return CASE_STUDIES
  return CASE_STUDIES.filter((study) => study.pillar === safePillar)
}
