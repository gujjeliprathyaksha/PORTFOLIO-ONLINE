import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const uploadApi = vi.hoisted(() => ({
  uploadAsset: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('../services/uploads.js', () => ({ uploadAsset: uploadApi.uploadAsset }))
vi.mock('react-hot-toast', () => ({ default: { error: uploadApi.toastError } }))

import ImageUploader from '../components/uploads/ImageUploader.jsx'

describe('ImageUploader resume PDF flow', () => {
  beforeEach(() => {
    uploadApi.uploadAsset.mockReset()
    uploadApi.toastError.mockReset()
  })

  it('announces upload progress and returns the uploaded asset', async () => {
    let resolveUpload
    uploadApi.uploadAsset.mockImplementation(() => new Promise((resolve) => { resolveUpload = resolve }))
    const onChange = vi.fn()
    const { container } = render(<ImageUploader value={null} onChange={onChange} folder="resumes" accept="pdf" />)
    const pdf = new File(['resume'], 'resume.pdf', { type: 'application/pdf' })

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [pdf] } })
    await waitFor(() => expect(uploadApi.uploadAsset).toHaveBeenCalledOnce())
    act(() => uploadApi.uploadAsset.mock.calls[0][2]({ loaded: 45, total: 100 }))
    expect(screen.getByRole('progressbar', { name: 'Upload progress' })).toHaveAttribute('aria-valuenow', '45')

    const asset = { url: 'https://assets.example/resume.pdf', publicId: 'resume', resourceType: 'raw', format: 'pdf', bytes: 6 }
    await act(async () => resolveUpload({ data: asset }))
    expect(onChange).toHaveBeenCalledWith(asset)
  })

  it('shows provider upload errors and does not discard the error silently', async () => {
    uploadApi.uploadAsset.mockRejectedValue({
      response: { status: 413, data: { success: false, code: 'FILE_TOO_LARGE', message: 'Upload exceeds server limit' } },
    })
    const { container } = render(<ImageUploader value={null} onChange={vi.fn()} folder="resumes" accept="pdf" />)
    const pdf = new File(['resume'], 'resume.pdf', { type: 'application/pdf' })

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [pdf] } })

    await waitFor(() => expect(uploadApi.toastError).toHaveBeenCalledWith('Upload exceeds server limit'))
  })

  it('rejects a non-PDF before uploading', () => {
    const { container } = render(<ImageUploader value={null} onChange={vi.fn()} folder="resumes" accept="pdf" />)
    const image = new File(['image'], 'resume.png', { type: 'image/png' })

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [image] } })

    expect(uploadApi.uploadAsset).not.toHaveBeenCalled()
    expect(uploadApi.toastError).toHaveBeenCalledWith('Choose a PDF file')
  })
})
