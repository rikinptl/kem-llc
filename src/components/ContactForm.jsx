import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CONTACT_LIMITS, validateContactForm } from '../lib/validation'
import { trackEvent } from '../lib/analytics'
import {
  CONTACT_TOPICS,
  contextPrefillMessage,
  hasContactContext,
  parseContactSearch,
  sourceLabel,
  timelineLabel,
  topicLabel,
} from '../lib/contactContext'

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  message: '',
  topic: '',
}

function errorGuidance(kind, detail) {
  if (kind === 'validation') {
    return detail || 'Please fill in name, email, and message, then try again.'
  }
  if (kind === 'network') {
    return 'The form could not reach the server. Check your connection and try again, or email kem.sales.us@gmail.com.'
  }
  if (kind === 'rate') {
    return 'Too many messages were sent from this network. Wait a few minutes, or email kem.sales.us@gmail.com.'
  }
  return detail || 'The message could not be sent. Try again, or email kem.sales.us@gmail.com directly.'
}

const ContactForm = ({ showHeader = true, className = '' }) => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const startedAtRef = useRef(Date.now())
  const startedTrackedRef = useRef(false)
  const prefillAppliedRef = useRef('')

  const context = useMemo(() => parseContactSearch(searchParams.toString()), [searchParams])
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [companyWebsite, setCompanyWebsite] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const [contextDismissed, setContextDismissed] = useState(false)

  useEffect(() => {
    startedAtRef.current = Date.now()
    setContextDismissed(false)
    const key = searchParams.toString()
    if (prefillAppliedRef.current === key) return
    prefillAppliedRef.current = key

    setFormData((current) => {
      const next = { ...current }
      if (context.topic) next.topic = context.topic
      const prefill = contextPrefillMessage(context)
      if (prefill && !current.message) next.message = prefill
      return next
    })
  }, [context, searchParams])

  const showContext = hasContactContext(context) && !contextDismissed

  const markStarted = () => {
    if (startedTrackedRef.current) return
    startedTrackedRef.current = true
    trackEvent('contact_form_start', {
      topic: formData.topic || context.topic || '',
      source: context.source || '',
    })
  }

  const handleChange = (e) => {
    markStarted()
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const clearContext = () => {
    setContextDismissed(true)
    setFormData((current) => ({
      ...current,
      topic: '',
      message: current.message === contextPrefillMessage(context) ? '' : current.message,
    }))
    navigate('/contact', { replace: true })
  }

  const resetForAnother = () => {
    setSubmitStatus(null)
    setSubmitted(null)
    setErrorMessage('')
    setFormData(EMPTY_FORM)
    setCompanyWebsite('')
    startedAtRef.current = Date.now()
    startedTrackedRef.current = false
    prefillAppliedRef.current = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus(null)
    setErrorMessage('')

    const validationError = validateContactForm(formData)
    if (validationError) {
      setSubmitStatus('error')
      setErrorMessage(errorGuidance('validation', validationError))
      trackEvent('contact_form_error', { reason: 'validation' })
      setIsSubmitting(false)
      return
    }

    trackEvent('contact_form_submit', {
      topic: formData.topic || context.topic || '',
      source: context.source || '',
      has_context: hasContactContext(context) && !contextDismissed,
    })

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          company: formData.company,
          message: formData.message,
          topic: formData.topic || context.topic || '',
          source: contextDismissed ? '' : context.source,
          timeline: contextDismissed ? '' : context.timeline,
          companyWebsite,
          startedAt: startedAtRef.current,
        }),
        signal: AbortSignal.timeout(15000),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const kind = response.status === 429 ? 'rate' : 'server'
        throw Object.assign(new Error(errorData.message || `Server error: ${response.status}`), { kind })
      }

      const data = await response.json()

      if (data.success) {
        const snapshot = {
          name: formData.name,
          email: formData.email,
          topic: formData.topic || context.topic || '',
          source: contextDismissed ? '' : context.source,
          message: formData.message,
        }
        setSubmitted(snapshot)
        setSubmitStatus('success')
        setFormData(EMPTY_FORM)
        trackEvent('contact_form_success', {
          topic: snapshot.topic,
          source: snapshot.source,
        })
      } else {
        throw new Error(data.message || 'Failed to send message')
      }
    } catch (error) {
      console.error('Error sending email:', error)
      const kind = error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'network' : error.kind || 'server'
      setSubmitStatus('error')
      setErrorMessage(errorGuidance(kind, kind === 'server' ? error.message : ''))
      trackEvent('contact_form_error', { reason: kind })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitStatus === 'success' && submitted) {
    return (
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08 }}
      >
        <div
          className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-[0_8px_40px_-16px_rgba(15,23,42,0.1)]"
          role="status"
          aria-live="polite"
        >
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">Message sent</p>
          <h2 className="font-display font-extrabold text-xl md:text-2xl text-slate-900 tracking-tight mb-3">
            Thanks, {submitted.name}. We have your note.
          </h2>
          <p className="text-slate-600 text-sm leading-relaxed mb-6">
            We read every message and reply within one business day. The first call is discovery, not a hard sell.
          </p>
          <dl className="space-y-3 rounded-2xl border border-slate-200 bg-kem-stone/40 p-4 text-sm">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Email</dt>
              <dd className="font-semibold text-slate-900">{submitted.email}</dd>
            </div>
            {submitted.topic ? (
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Topic</dt>
                <dd className="font-semibold text-slate-900">{topicLabel(submitted.topic)}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Message</dt>
              <dd className="text-slate-700 whitespace-pre-wrap">{submitted.message}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={resetForAnother}
            className="landing-pill-secondary mt-6 !py-2.5 !px-6 !text-sm"
          >
            Send another inquiry
          </button>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08 }}
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-[0_8px_40px_-16px_rgba(15,23,42,0.1)]">
        {showHeader && (
          <>
            <h2 className="font-display font-extrabold text-xl md:text-2xl text-slate-900 tracking-tight mb-2">
              Project details
            </h2>
            <p className="text-slate-500 text-sm mb-6">
              A few fields. We&apos;ll follow up with next steps, not a generic pitch deck.
            </p>
          </>
        )}

        {showContext && (
          <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-kem-sky/70 px-3 py-2.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Inquiry context</span>
            {context.topic ? (
              <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-900 border border-slate-200">
                {topicLabel(context.topic)}
              </span>
            ) : null}
            {context.source ? (
              <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                From {sourceLabel(context.source)}
              </span>
            ) : null}
            {context.timeline ? (
              <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                {timelineLabel(context.timeline)}
              </span>
            ) : null}
            <button
              type="button"
              onClick={clearContext}
              className="ml-auto text-xs font-semibold text-slate-600 underline-offset-2 hover:underline"
            >
              Remove context
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div aria-hidden="true" className="absolute -left-[10000px] h-0 w-0 overflow-hidden">
            <label htmlFor="companyWebsite">Company website</label>
            <input
              type="text"
              id="companyWebsite"
              name="companyWebsite"
              value={companyWebsite}
              onChange={(e) => setCompanyWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                onFocus={markStarted}
                required
                maxLength={CONTACT_LIMITS.name}
                className="form-input"
                placeholder="Your name"
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Email *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                onFocus={markStarted}
                required
                maxLength={CONTACT_LIMITS.email}
                className="form-input"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label htmlFor="phone" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Phone
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                onFocus={markStarted}
                maxLength={CONTACT_LIMITS.phone}
                className="form-input"
                placeholder="+1 (555) 123-4567"
              />
            </div>
            <div>
              <label htmlFor="company" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Company
              </label>
              <input
                type="text"
                id="company"
                name="company"
                value={formData.company}
                onChange={handleChange}
                onFocus={markStarted}
                maxLength={CONTACT_LIMITS.company}
                className="form-input"
                placeholder="Company name"
              />
            </div>
          </div>

          <div>
            <label htmlFor="topic" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Topic
            </label>
            <select
              id="topic"
              name="topic"
              value={formData.topic}
              onChange={handleChange}
              onFocus={markStarted}
              className="form-input"
            >
              <option value="">Select a topic (optional)</option>
              {CONTACT_TOPICS.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="message" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Message *
            </label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              onFocus={markStarted}
              required
              maxLength={CONTACT_LIMITS.message}
              rows={5}
              className="form-input resize-none"
              placeholder="What are you trying to solve? Timeline, stack, team size."
            />
          </div>

          {submitStatus === 'error' && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
              role="alert"
            >
              {errorMessage}
            </motion.div>
          )}

          <motion.button
            type="submit"
            disabled={isSubmitting}
            className="landing-pill-primary w-full sm:w-auto !px-10 disabled:opacity-50 disabled:cursor-not-allowed"
            whileHover={{ scale: isSubmitting ? 1 : 1.01 }}
            whileTap={{ scale: isSubmitting ? 1 : 0.99 }}
          >
            {isSubmitting ? 'Sending...' : 'Send message'}
          </motion.button>
        </form>
      </div>
    </motion.div>
  )
}

export default ContactForm
