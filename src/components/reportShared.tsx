import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { Severity } from '../engine/types'

export const severityOrder = ['critical', 'high', 'medium', 'low'] as const
export const severityLabels: Record<Severity, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`severity-badge tone-${severity}`}><span />{severityLabels[severity]}</span>
}

async function copyToClipboard(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return
    }
  } catch {
    // A browser can expose the clipboard API but deny it.
  }
  const previous = document.activeElement as HTMLElement | null
  const input = document.createElement('textarea')
  input.value = text
  input.className = 'visually-hidden'
  input.tabIndex = -1
  document.body.append(input)
  try {
    input.select()
    if (!document.execCommand('copy')) throw new Error('Clipboard unavailable')
  } finally {
    input.remove()
    previous?.focus()
  }
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [result, setResult] = useState<{ text: string; copied: boolean }>()
  const copied = result?.text === text && result.copied
  const failed = result?.text === text && !result.copied
  return (
    <span className="copy-control">
      <button type="button" className="btn btn-secondary btn-small" onClick={async () => {
        try {
          await copyToClipboard(text)
          setResult({ text, copied: true })
        } catch {
          setResult({ text, copied: false })
        }
      }}>
        {copied ? <Check size={15} /> : <Copy size={15} />}{label}
      </button>
      {copied && <span className="status-text" role="status">Copied.</span>}
      {failed && <span className="status-error" role="alert">Could not copy. Select and copy the text manually.</span>}
    </span>
  )
}
