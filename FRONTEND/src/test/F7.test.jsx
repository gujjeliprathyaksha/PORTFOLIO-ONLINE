import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ContactSection from '../components/public/ContactSection.jsx'
import AdminInboxPage from '../pages/admin/AdminInboxPage.jsx'
import { mapContactError, validateContact } from '../utils/contact.js'

vi.mock('../services/messages.js', () => ({
  getMessages: vi.fn(() => Promise.resolve({ data: [{ id: 'msg-failed', name: 'Email Failure', email: 'emailfailed@example.com', subject: 'Reply failure', message: 'Sample message', status: 'new', replies: [] }], meta: { page: 1, totalPages: 1, total: 1 } })),
  getMessage: vi.fn(() => Promise.resolve({ data: { id: 'msg-failed', name: 'Email Failure', email: 'emailfailed@example.com', subject: 'Reply failure', message: 'Sample message', status: 'new', replies: [] } })),
  setMessageStatus: vi.fn(),
  replyToMessage: vi.fn(() => Promise.reject({ response: { status: 502, data: { success: false, message: 'The reply email could not be sent', code: 'EMAIL_FAILED', errors: [] } } })),
  deleteMessage: vi.fn(),
}))

describe('F-7 contact and inbox', () => {
  it('validates name, subject and message limits', () => {
    const errors = validateContact({ type: 'contact', name: 'A', email: 'bad', subject: 'Hi', message: 'short' })
    expect(errors.name).toBeTruthy()
    expect(errors.email).toBeTruthy()
    expect(errors.subject).toBeTruthy()
    expect(errors.message).toBeTruthy()
  })

  it('requires company for recruiter messages and maps 429', () => {
    expect(validateContact({ type: 'recruiter', name: 'Sample Name', email: 'sample@example.com', subject: 'Sample subject', message: 'This is a long enough sample message.' }).company).toBeTruthy()
    expect(mapContactError({ code: 'RATE_LIMITED', status: 429, message: 'error', errors: [] }))
      .toBe('Too many messages, try again later')
  })

  it('keeps honeypot present, empty and visually hidden', () => {
    render(<ContactSection />)
    const honeypot = document.querySelector('input[name="website"]')
    expect(honeypot).not.toBeNull()
    expect(honeypot).toHaveAttribute('tabindex', '-1')
    expect(honeypot).toHaveAttribute('aria-hidden', 'true')
    expect(honeypot).toHaveValue('')
  })

  it('maps backend field errors and failed reply text remains controllable', async () => {
    render(<ContactSection />)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'A' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'bad' } })
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Hi' } })
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'short' } })
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getByText('Name must be 2 to 80 characters')).toBeInTheDocument()
    expect(mapContactError({ status: 400, code: 'VALIDATION_ERROR', message: 'Validation failed', errors: [{ field: 'subject', message: 'Subject is invalid' }] }))
      .toContain('Subject is invalid')
  })

  it('keeps failed reply text in the inbox', async () => {
    render(<AdminInboxPage />)
    await screen.findByText('Reply failure')
    await userEvent.click(screen.getByText('Reply failure'))
    const reply = await screen.findByLabelText('Reply')
    await userEvent.type(reply, 'Keep this reply text')
    await userEvent.click(screen.getByRole('button', { name: 'Send reply' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(reply).toHaveValue('Keep this reply text')
  })
})
