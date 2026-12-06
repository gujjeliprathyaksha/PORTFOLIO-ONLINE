import { useState } from 'react'
import { sendContact } from '../../services/contact.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, Input, Select, Textarea } from '../ui/UI.jsx'
import { validateContact, mapContactError } from '../../utils/contact.js'

const initial = {
  type: 'contact',
  name: '',
  email: '',
  subject: '',
  message: '',
  company: '',
  website: '',
}

export default function ContactSection() {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState(false)
  const [serverError, setServerError] = useState('')

  const setField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
  }

  const submit = async (event) => {
    event.preventEventDefault?.()
    event.preventDefault()
    setServerError('')
    setSuccess(false)
    const validation = validateContact(form)
    setErrors(validation)
    if (Object.keys(validation).length) return
    if (form.website) {
      setServerError('Submission rejected')
      return
    }

    setSending(true)
    try {
      const response = await sendContact(form)
      if (response.status === 201) {
        setSuccess(true)
        setForm(initial)
      }
    } catch (error) {
      setServerError(mapContactError(normaliseError(error)))
    } finally {
      setSending(false)
    }
  }

  return (
    <section id="contact" className="scroll-mt-24 pt-16">
      <h2 className="page-title">Contact</h2>
      <Card className="mt-6">
        {success ? (
          <div role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-500">
            Your message was received. Thank you.
          </div>
        ) : null}
        <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={submit} noValidate>
          <Select label="Message type" value={form.type} onChange={(event) => setField('type', event.target.value)}><option value="contact">General contact</option><option value="recruiter">Recruiter enquiry</option><option value="collaboration">Collaboration request</option></Select>
          {form.type === 'recruiter' ? <Input label="Company" value={form.company} onChange={(event) => setField('company', event.target.value)} error={errors.company} /> : <div />}
          <Input label="Name" value={form.name} onChange={(event) => setField('name', event.target.value)} error={errors.name} />
          <Input label="Email" type="email" value={form.email} onChange={(event) => setField('email', event.target.value)} error={errors.email} />
          <div className="md:col-span-2"><Input label="Subject" value={form.subject} onChange={(event) => setField('subject', event.target.value)} error={errors.subject} /></div>
          <div className="md:col-span-2">
            <Textarea label="Message" value={form.message} onChange={(event) => setField('message', event.target.value)} error={errors.message} />
            <p className="mt-1 text-right text-xs text-muted">{form.message.length} / 2000</p>
          </div>
          <input
            name="website"
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(event) => setField('website', event.target.value)}
            className="sr-only"
          />
          {serverError ? <p role="alert" className="md:col-span-2 text-sm text-red-500">{serverError}</p> : null}
          <div className="md:col-span-2"><Button type="submit" loading={sending}>Send message</Button></div>
        </form>
      </Card>
    </section>
  )
}
