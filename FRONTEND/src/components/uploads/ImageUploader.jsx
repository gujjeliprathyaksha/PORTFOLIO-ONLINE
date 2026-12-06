import { useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { uploadAsset } from '../../services/uploads.js'
import { normaliseError } from '../../services/http.js'
import { Button, ProgressBar } from '../ui/UI.jsx'
import { t } from '../../i18n'

export function validateUploadFile(file, accept = 'image') {
  const pdf = accept === 'pdf' || accept?.includes('pdf')
  if (pdf && file.type === 'application/pdf') {
    if (file.size > 10 * 1024 * 1024) return t('upload.pdfSize')
    return ''
  }
  const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!imageTypes.includes(file.type)) return t('upload.invalidType')
  if (file.size > 5 * 1024 * 1024) return t('upload.imageSize')
  return ''
}

export default function ImageUploader({
  value,
  onChange,
  folder = 'portfolio',
  multiple = false,
  maxFiles = 8,
  accept = 'image',
}) {
  const inputRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const values = multiple ? (Array.isArray(value) ? value : []) : (value ? [value] : [])

  const remove = (index) => {
    if (multiple) onChange(values.filter((_, itemIndex) => itemIndex !== index))
    else onChange(null)
  }

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || [])
    if (multiple && values.length + files.length > maxFiles) {
      toast.error(`${t('upload.maxFiles')}: ${maxFiles}`)
      return
    }
    for (const file of files) {
      const validation = validateUploadFile(file, accept)
      if (validation) {
        toast.error(validation)
        continue
      }
      setUploading(true)
      setProgress(0)
      try {
        const result = await uploadAsset(file, folder, (eventProgress) => {
          const percent = eventProgress.total
            ? Math.round((eventProgress.loaded * 100) / eventProgress.total)
            : 0
          setProgress(percent)
        })
        const asset = result.data
        onChange(multiple ? [...values, asset].slice(0, maxFiles) : asset)
      } catch (error) {
        const normalized = normaliseError(error)
        toast.error(normalized.message)
      } finally {
        setUploading(false)
        setProgress(0)
        if (inputRef.current) inputRef.current.value = ''
      }
    }
  }

  return (
    <div className="space-y-3">
      <input ref={inputRef} className="sr-only" type="file" accept={accept === 'pdf' ? 'application/pdf' : 'image/jpeg,image/png,image/webp'} multiple={multiple} onChange={handleFiles} />
      <Button type="button" variant="secondary" loading={uploading} onClick={() => inputRef.current?.click()}><ImagePlus size={17} />{t('upload.choose')}</Button>
      {uploading ? <ProgressBar value={progress} /> : null}
      {values.length > 0 ? (
        <div className={`grid gap-3 ${multiple ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>
          {values.map((asset, index) => (
            <div key={asset.publicId || asset.url || index} className="relative overflow-hidden rounded-xl border border-border">
              {asset.resourceType === 'image' || asset.url?.match(/\.(jpg|jpeg|png|webp)$/i) ? <img src={asset.url} alt="" width="800" height="400" loading="lazy" decoding="async" className="h-40 w-full object-cover" /> : <div className="grid h-40 place-items-center text-sm text-muted">{asset.url}</div>}
              <button type="button" onClick={() => remove(index)} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-lg bg-slate-950/80 text-white" aria-label={t('upload.remove')}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
