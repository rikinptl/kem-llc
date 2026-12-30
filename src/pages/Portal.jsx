import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { isPortalSetupError } from '../lib/portalData'
import { loadPortalData } from '../lib/loadPortalData'
import ClientProjectView from '../components/portal/ClientProjectView'
import PortalEmptyState from '../components/portal/PortalEmptyState'
import PortalSetupNotice from '../components/portal/PortalSetupNotice'
import PortalShell from '../components/portal/PortalShell'

export default function Portal() {
  const { user, access, signOut, loading } = useAuth()
  const isAdmin = Boolean(access?.isOwner)

  const [portalData, setPortalData] = useState(null)
  const [projects, setProjects] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [updates, setUpdates] = useState([])
  const [pageError, setPageError] = useState('')
  const [setupError, setSetupError] = useState('')
  const [ready, setReady] = useState(false)

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedId) || projects[0] || null,
    [projects, selectedId]
  )

  const refreshProjects = useCallback(
    async (dataApi, preferredId) => {
      const list = isAdmin ? await dataApi.listAllProjects() : await dataApi.listProjectsForClient(user.email)
      setProjects(list)
      const nextId = preferredId && list.some((project) => project.id === preferredId) ? preferredId : list[0]?.id || ''
      setSelectedId(nextId)
      return { list, nextId }
    },
    [isAdmin, user]
  )

  useEffect(() => {
    let active = true

    async function boot() {
      if (!user?.email) return
      setReady(false)
      setSetupError('')
      setPageError('')
      try {
        const dataApi = await loadPortalData()
        if (!active) return
        setPortalData(dataApi)
        await refreshProjects(dataApi)
      } catch (err) {
        if (!active) return
        if (isPortalSetupError(err)) {
          setSetupError(err.message || 'Firestore is not configured.')
        } else {
          setPageError(err.message || 'Could not load project data.')
        }
      } finally {
        if (active) setReady(true)
      }
    }

    boot()
    return () => {
      active = false
    }
  }, [user, refreshProjects])

  useEffect(() => {
    let active = true

    async function loadUpdates() {
      if (!portalData || !selectedProject?.id) {
        setUpdates([])
        return
      }
      try {
        const list = await portalData.listProjectUpdates(selectedProject.id)
        if (active) setUpdates(list)
      } catch (err) {
        if (!active) return
        if (isPortalSetupError(err)) {
          setSetupError(err.message || 'Firestore is not configured.')
        } else {
          setPageError(err.message || 'Could not load project updates.')
        }
      }
    }

    loadUpdates()
    return () => {
      active = false
    }
  }, [portalData, selectedProject])

  if (loading || !ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F6]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-kem-accent border-t-transparent" />
      </div>
    )
  }

  return (
    <PortalShell email={user?.email} isAdmin={isAdmin} onSignOut={signOut}>
      {setupError ? <PortalSetupNotice message={setupError} /> : null}

      {!setupError && pageError ? (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{pageError}</div>
      ) : null}

      {!setupError && projects.length > 1 ? (
        <div className="mb-6">
          <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500" htmlFor="project-switcher">
            Project
          </label>
          <select
            id="project-switcher"
            className="form-input mt-2 max-w-md"
            value={selectedProject?.id || ''}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {!setupError && selectedProject ? <ClientProjectView project={selectedProject} updates={updates} /> : null}

      {!setupError && !selectedProject && !isAdmin ? <PortalEmptyState email={user?.email} onSignOut={signOut} /> : null}

      {!setupError && !selectedProject && isAdmin ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
          <h1 className="font-display text-2xl font-semibold text-kem-ink">No projects yet</h1>
          <p className="mt-3 text-slate-600">Open Admin CRM to add a client and create the first project.</p>
        </section>
      ) : null}
    </PortalShell>
  )
}
