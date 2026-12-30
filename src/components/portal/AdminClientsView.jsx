import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CRM_CLIENT_STATUSES, asPlainText } from '../../lib/portalData'
import Field from './Field'
import { CRM_STATUS_STYLES } from './statusStyles'

const EMPTY_CONTACT = { name: '', email: '', phone: '' }
const EMPTY_CLIENT = {
  companyName: '',
  status: 'lead',
  notes: '',
  contacts: [{ ...EMPTY_CONTACT }],
}

function clientToForm(client) {
  return {
    companyName: client.companyName || '',
    status: client.status || 'lead',
    notes: client.notes || '',
    contacts: (client.contacts || []).length ? client.contacts.map((item) => ({ ...item })) : [{ ...EMPTY_CONTACT }],
  }
}

export default function AdminClientsView({
  clients,
  selectedClient,
  onSelectClient,
  onCreateClient,
  onUpdateClient,
  onDeleteClient,
  busy,
  error,
}) {
  const [createForm, setCreateForm] = useState(EMPTY_CLIENT)
  const [editForm, setEditForm] = useState(selectedClient ? clientToForm(selectedClient) : EMPTY_CLIENT)

  useEffect(() => {
    if (selectedClient) setEditForm(clientToForm(selectedClient))
  }, [selectedClient])

  async function handleCreate(event) {
    event.preventDefault()
    const created = await onCreateClient(createForm)
    if (created) setCreateForm({ ...EMPTY_CLIENT, contacts: [{ ...EMPTY_CONTACT }] })
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!selectedClient) return
    await onUpdateClient(selectedClient.id, editForm)
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      ) : null}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h1 className="font-display text-2xl font-semibold text-kem-ink">Clients and companies</h1>
        <p className="mt-2 text-sm text-slate-600">
          CRM records stay admin-only. Notes and lead status are never copied onto project documents.
        </p>
        {clients.length === 0 ? (
          <p className="mt-6 text-sm text-slate-600">No clients yet. Add the first company below.</p>
        ) : (
          <ul className="mt-6 divide-y divide-slate-100">
            {clients.map((client) => {
              const primary = client.contacts?.[0] || {}
              return (
                <li key={client.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-kem-ink">{asPlainText(client.companyName)}</p>
                    <p className="mt-1 break-words text-sm text-slate-600">
                      {asPlainText(primary.name) || 'No contact'} · {asPlainText(primary.email) || 'No email'}
                      {primary.phone ? ` · ${asPlainText(primary.phone)}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${CRM_STATUS_STYLES[client.status] || CRM_STATUS_STYLES.lead}`}>
                      {asPlainText(client.status)}
                    </span>
                    <Link
                      to={`/portal/admin/clients/${client.id}`}
                      className="landing-pill-secondary !px-4 !py-2 !text-sm"
                      onClick={() => onSelectClient(client.id)}
                    >
                      Edit
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-kem-ink">Add client</h2>
        <form className="mt-6 grid gap-4" onSubmit={handleCreate}>
          <ClientFields idPrefix="create-client" form={createForm} onChange={setCreateForm} />
          <button type="submit" disabled={busy} className="landing-pill-primary w-full !py-3 !text-sm sm:w-auto">
            Save client
          </button>
        </form>
      </section>

      {selectedClient ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-kem-ink">Edit {asPlainText(selectedClient.companyName)}</h2>
          <form className="mt-6 grid gap-4" onSubmit={handleUpdate}>
            <ClientFields idPrefix="edit-client" form={editForm} onChange={setEditForm} />
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className="landing-pill-primary !px-5 !py-3 !text-sm">
                Save changes
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDeleteClient(selectedClient.id)}
                className="landing-pill-secondary !px-5 !py-3 !text-sm"
              >
                Delete client
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  )
}

function ClientFields({ idPrefix, form, onChange }) {
  function setField(key, value) {
    onChange((current) => ({ ...current, [key]: value }))
  }

  function setContact(index, key, value) {
    onChange((current) => ({
      ...current,
      contacts: current.contacts.map((contact, contactIndex) =>
        contactIndex === index ? { ...contact, [key]: value } : contact
      ),
    }))
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${idPrefix}-company`} label="Company name">
          <input
            id={`${idPrefix}-company`}
            className="form-input"
            value={form.companyName}
            onChange={(event) => setField('companyName', event.target.value)}
            required
          />
        </Field>
        <Field id={`${idPrefix}-status`} label="Status">
          <select
            id={`${idPrefix}-status`}
            className="form-input"
            value={form.status}
            onChange={(event) => setField('status', event.target.value)}
          >
            {CRM_CLIENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {form.contacts.map((contact, index) => (
        <fieldset key={`${idPrefix}-contact-${index}`} className="grid gap-4 rounded-2xl border border-slate-100 p-4 sm:grid-cols-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
            Contact {index + 1}
          </legend>
          <Field id={`${idPrefix}-contact-name-${index}`} label="Name">
            <input
              id={`${idPrefix}-contact-name-${index}`}
              className="form-input"
              value={contact.name}
              onChange={(event) => setContact(index, 'name', event.target.value)}
              required
            />
          </Field>
          <Field id={`${idPrefix}-contact-email-${index}`} label="Email">
            <input
              id={`${idPrefix}-contact-email-${index}`}
              className="form-input"
              type="email"
              value={contact.email}
              onChange={(event) => setContact(index, 'email', event.target.value)}
              required
            />
          </Field>
          <Field id={`${idPrefix}-contact-phone-${index}`} label="Phone">
            <input
              id={`${idPrefix}-contact-phone-${index}`}
              className="form-input"
              value={contact.phone}
              onChange={(event) => setContact(index, 'phone', event.target.value)}
            />
          </Field>
        </fieldset>
      ))}

      <button
        type="button"
        className="landing-pill-secondary w-full !py-3 !text-sm sm:w-auto"
        onClick={() => onChange((current) => ({ ...current, contacts: [...current.contacts, { ...EMPTY_CONTACT }] }))}
      >
        Add contact
      </button>

      <Field id={`${idPrefix}-notes`} label="Internal notes">
        <textarea
          id={`${idPrefix}-notes`}
          className="form-input min-h-[120px]"
          value={form.notes}
          onChange={(event) => setField('notes', event.target.value)}
        />
      </Field>
    </>
  )
}
