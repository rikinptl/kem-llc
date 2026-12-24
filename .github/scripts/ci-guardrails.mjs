#!/usr/bin/env node
/**
 * Lightweight CI guardrails for the public site bundle and source.
 * Fails the job when any check does not pass.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const ROOT = process.cwd()
const EMDASH = '\u2014'
const VITE_EMAIL_KEYS = [
  'VITE_OWNER_EMAILS',
  'VITE_ALLOWED_EMAILS',
  'VITE_COLLEAGUE_EMAILS',
]
const TEXT_EXTENSIONS = new Set([
  '.css',
  '.html',
  '.js',
  '.jsx',
  '.json',
  '.map',
  '.md',
  '.mjs',
  '.svg',
  '.ts',
  '.tsx',
  '.txt',
  '.xml',
])
const FIREBASE_SDK_MARKERS = [
  '@firebase/',
  'firebase/app',
  'firebase/auth',
  'firebase/firestore',
  'FirebaseError',
]

const failures = []

function walk(dir, files = []) {
  if (!existsSync(dir)) return files
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stats = statSync(path)
    if (stats.isDirectory()) walk(path, files)
    else files.push(path)
  }
  return files
}

function isTextFile(path) {
  const ext = extname(path).toLowerCase()
  return TEXT_EXTENSIONS.has(ext)
}

function readText(path) {
  return readFileSync(path, 'utf8')
}

function rel(path) {
  return relative(ROOT, path) || path
}

function scanDirs(dirs) {
  const files = []
  for (const dir of dirs) {
    walk(join(ROOT, dir), files)
  }
  return files.filter(isTextFile)
}

function checkEmDashes() {
  const hits = []
  for (const file of scanDirs(['src', 'public', 'dist'])) {
    if (readText(file).includes(EMDASH)) hits.push(rel(file))
  }
  if (hits.length > 0) {
    failures.push(`Found em dash (U+2014) in:\n  ${hits.join('\n  ')}`)
  } else {
    console.log('OK: zero em dashes in src/, public/, and dist/')
  }
}

function checkViteEmailAllowlists() {
  const hits = []
  for (const file of scanDirs(['src', 'dist'])) {
    const text = readText(file)
    for (const key of VITE_EMAIL_KEYS) {
      if (text.includes(key)) hits.push(`${rel(file)} (${key})`)
    }
  }
  if (hits.length > 0) {
    failures.push(`Found retired VITE_* email allow-list references in:\n  ${hits.join('\n  ')}`)
  } else {
    console.log('OK: zero VITE_OWNER_EMAILS / VITE_ALLOWED_EMAILS / VITE_COLLEAGUE_EMAILS in src/ or dist/')
  }
}

function checkFirebaseNotInPublicEntry() {
  const assetsDir = join(ROOT, 'dist', 'assets')
  if (!existsSync(assetsDir)) {
    failures.push('dist/assets is missing; run npm run build before guardrails')
    return
  }

  const entryBundles = readdirSync(assetsDir).filter((name) => /^index-.*\.js$/.test(name))
  if (entryBundles.length === 0) {
    failures.push('No public entry bundle matching dist/assets/index-*.js')
    return
  }

  const hits = []
  for (const name of entryBundles) {
    const path = join(assetsDir, name)
    const text = readText(path)
    const markers = FIREBASE_SDK_MARKERS.filter((marker) => text.includes(marker))
    if (markers.length > 0) {
      hits.push(`${rel(path)} (${markers.join(', ')})`)
    }
  }

  if (hits.length > 0) {
    failures.push(`Firebase SDK appeared in the public entry bundle:\n  ${hits.join('\n  ')}`)
  } else {
    console.log(`OK: Firebase SDK is absent from ${entryBundles.map((name) => `dist/assets/${name}`).join(', ')}`)
  }
}

checkEmDashes()
checkViteEmailAllowlists()
checkFirebaseNotInPublicEntry()

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`GUARDRAIL FAILED: ${failure}`)
  }
  process.exit(1)
}

console.log('All CI guardrails passed')
