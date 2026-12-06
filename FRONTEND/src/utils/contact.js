export function validateContact(values) {
  const errors = {}
  if (!values.name || values.name.trim().length < 2 || values.name.trim().length > 80) {
    errors.name = 'Name must be 2 to 80 characters'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email || '')) {
    errors.email = 'Enter a valid email address'
  }
  if (!values.subject || values.subject.trim().length < 3 || values.subject.trim().length > 120) {
    errors.subject = 'Subject must be 3 to 120 characters'
  }
  if (!values.message || values.message.length < 10 || values.message.length > 2000) {
    errors.message = 'Message must be 10 to 2000 characters'
  }
  if (values.type === 'recruiter' && (!values.company || values.company.trim().length === 0)) {
    errors.company = 'Company is required for recruiter enquiries'
  }
  return errors
}

export function mapContactError(normalized) {
  if (normalized.code === 'RATE_LIMITED') return 'Too many messages, try again later'
  if (normalized.code === 'EMAIL_NOT_CONFIGURED') return normalized.message
  if (normalized.code === 'EMAIL_FAILED') return normalized.message
  if (normalized.status === 400 && normalized.errors?.length) {
    return normalized.errors.map((error) => error.message).join(', ')
  }
  return normalized.message
}
