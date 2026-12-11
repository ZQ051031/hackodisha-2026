import { useRef, useState } from 'react'
import { Check, FileUp, LoaderCircle, UploadCloud } from 'lucide-react'
import { extractTextFromFile } from '../engine/extractors'

export function FileUpload({ label, compact = false, onText, onBusy }: {
  label: string
  compact?: boolean
  onText: (text: string, file: File) => void
  onBusy: (busy: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const busy = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState<{ kind: 'pending' | 'error' | 'success'; text: string }>()

  async function extract(file?: File) {
    if (!file || busy.current) return
    busy.current = true
    onBusy(true)
    setStatus({ kind: 'pending', text: `Reading ${file.name}…` })
    try {
      const text = await extractTextFromFile(file)
      onText(text, file)
      setStatus({ kind: 'success', text: `Loaded ${file.name}` })
    } catch (error) {
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : 'Could not read this file.' })
    } finally {
      busy.current = false
      onBusy(false)
    }
  }

  const pending = status?.kind === 'pending'
  return (
    <div className="file-import">
      <input
        ref={input}
        className="visually-hidden"
        type="file"
        tabIndex={-1}
        aria-label={label}
        accept=".pdf,.docx,.txt,.md"
        disabled={pending}
        onChange={(event) => {
          void extract(event.currentTarget.files?.[0])
          event.currentTarget.value = ''
        }}
      />
      <div
        className={compact ? 'compact-upload' : `dropzone${dragging ? ' drag-active' : ''}`}
        onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
        onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void extract(event.dataTransfer.files[0])
        }}
      >
        {!compact && (
          <>
            <span className="upload-symbol"><UploadCloud size={26} strokeWidth={1.75} /></span>
            <p className="drop-heading">Drop a contract here</p>
            <p className="file-types">PDF, DOCX, TXT, or Markdown</p>
          </>
        )}
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => input.current?.click()}>
          {pending ? <LoaderCircle className="spinner" size={16} /> : <FileUp size={16} />}
          {pending ? 'Reading file…' : compact ? label : 'Browse files'}
        </button>
      </div>
      {status && (
        <p className={status.kind === 'error' ? 'status-error' : 'file-status'} role={status.kind === 'error' ? 'alert' : 'status'}>
          {status.kind === 'success' && <Check size={15} />} {status.text}
        </p>
      )}
    </div>
  )
}
