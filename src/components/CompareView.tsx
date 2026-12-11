import { useState } from 'react'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CheckCircle2, CircleMinus, CirclePlus, GitCompare, Layers2 } from 'lucide-react'
import { samples } from '../data/samples'
import { compareDocuments } from '../engine/diff'
import type { ComparisonReport, DiffSegment, Finding } from '../engine/types'
import { FileUpload } from './FileUpload'
import { SeverityBadge } from './reportShared'

const revisedLease = samples.find((sample) => sample.id === 'apartment-lease-v2')!
const originalLease = samples.find((sample) => sample.id === revisedLease.revisedOf)!
type Version = { text: string; title?: string }

function FindingChanges({ title, findings, kind }: { title: string; findings: Finding[]; kind: 'resolved' | 'introduced' | 'persisting' }) {
  const Icon = kind === 'resolved' ? CheckCircle2 : kind === 'introduced' ? CirclePlus : CircleMinus
  return (
    <section className={`surface change-card change-${kind}`}>
      <h3><Icon size={19} /> {title} <span>{findings.length}</span></h3>
      {findings.length ? (
        <ul>{findings.map((finding) => (
          <li key={finding.id}><SeverityBadge severity={finding.severity} /><strong>{finding.title}</strong><p>{finding.matchedText}</p></li>
        ))}</ul>
      ) : <p className="muted">No {kind} findings.</p>}
    </section>
  )
}

function LineDiff({ segments }: { segments: DiffSegment[] }) {
  let oldLine = 0
  let newLine = 0
  if (!segments.length) return <p className="inline-empty">No lines to compare.</p>
  return (
    <div className="diff-scroll" tabIndex={0} aria-label="Line-by-line changes">
      <table className="diff-table">
        <thead className="visually-hidden"><tr><th>Original line</th><th>Revised line</th><th>Change type</th><th>Text</th></tr></thead>
        <tbody>{segments.flatMap((segment) => segment.lines.map((line) => {
          const before = segment.type !== 'added' ? ++oldLine : undefined
          const after = segment.type !== 'removed' ? ++newLine : undefined
          return (
            <tr key={`${before ?? 'x'}:${after ?? 'x'}`} className={`diff-${segment.type}`}>
              <td>{before}</td><td>{after}</td>
              <td><span className="visually-hidden">{segment.type === 'equal' ? 'Unchanged' : segment.type}</span><span aria-hidden="true">{segment.type === 'added' ? '+' : segment.type === 'removed' ? '−' : ' '}</span></td>
              <td className="diff-text">{line || '\u00a0'}</td>
            </tr>
          )
        }))}</tbody>
      </table>
    </div>
  )
}

function ComparisonResults({ report }: { report: ComparisonReport }) {
  const { baseReport, revisedReport, riskScoreDelta, resolvedFindings, introducedFindings, persistingFindings, segments } = report
  const improved = riskScoreDelta < 0
  const DeltaIcon = improved ? ArrowDownLeft : riskScoreDelta > 0 ? ArrowUpRight : ArrowRight
  const identical = segments.every(({ type }) => type === 'equal')
  return (
    <section className="compare-results" aria-labelledby="compare-results-title">
      <div className="surface compare-score">
        <div>
          <p className="eyebrow"><Layers2 size={15} /> VERSION REVIEW</p>
          <h2 id="compare-results-title">Risk Score Delta</h2>
          <p>{improved ? 'Fewer or less severe risk signals in the revised document.' : riskScoreDelta > 0 ? 'More or higher-weighted risk signals in the revised document.' : 'The overall risk score did not change.'}</p>
        </div>
        <div className="compare-score-values">
          <div><span title={baseReport.title}>Original (v1)</span><strong>{baseReport.riskScore}<small>/100</small></strong></div>
          <ArrowRight size={22} aria-label="to" />
          <div><span title={revisedReport.title}>Revised (v2)</span><strong>{revisedReport.riskScore}<small>/100</small></strong></div>
          <strong className={`delta-pill ${improved ? 'tone-low' : riskScoreDelta > 0 ? 'tone-high' : ''}`}><DeltaIcon size={17} />{riskScoreDelta > 0 ? '+' : ''}{riskScoreDelta} pts</strong>
        </div>
      </div>
      <div className="change-grid" aria-label="Finding changes">
        <FindingChanges kind="resolved" title="Resolved" findings={resolvedFindings} />
        <FindingChanges kind="introduced" title="Introduced" findings={introducedFindings} />
        <FindingChanges kind="persisting" title="Persisting" findings={persistingFindings} />
      </div>
      <section className="surface diff-panel" aria-labelledby="line-diff-title">
        <div className="workspace-heading">
          <span className="icon-tile"><GitCompare size={19} /></span>
          <div><h2 id="line-diff-title">Line Diff</h2><p>{identical ? 'No line changes between these versions.' : 'Deletions from the original and additions to the revision.'}</p></div>
          <div className="diff-legend"><span className="legend-removed">− Removed</span><span className="legend-added">+ Added</span></div>
        </div>
        <LineDiff segments={segments} />
      </section>
    </section>
  )
}

export function CompareView() {
  const [original, setOriginal] = useState<Version>({ text: '' })
  const [revised, setRevised] = useState<Version>({ text: '' })
  const [busyBase, setBusyBase] = useState(false)
  const [busyRevised, setBusyRevised] = useState(false)
  const [comparison, setComparison] = useState<ComparisonReport>()
  const [uploadKey, setUploadKey] = useState(0)
  const busy = busyBase || busyRevised

  function loadSample() {
    setOriginal({ text: originalLease.text, title: originalLease.title })
    setRevised({ text: revisedLease.text, title: revisedLease.title })
    setComparison(compareDocuments(originalLease.text, revisedLease.text, originalLease.title, revisedLease.title))
    setUploadKey((current) => current + 1)
  }

  return (
    <section>
      <div className="page-intro compare-intro">
        <div>
          <p className="eyebrow"><GitCompare size={16} /> TRACK CONTRACT CHANGES</p>
          <h1>Compare versions<span className="title-dot">.</span></h1>
          <p>See what changed in the wording and which risks disappeared, appeared, or stayed.</p>
        </div>
        <button type="button" className="btn btn-secondary sample-compare" disabled={busy} onClick={loadSample}>Load Sample Comparison (Lease v1 → v2) <ArrowUpRight size={17} /></button>
      </div>
      <form className="compare-form" onSubmit={(event) => {
        event.preventDefault()
        if (!busy && original.text.trim() && revised.text.trim()) setComparison(compareDocuments(original.text, revised.text, original.title, revised.title))
      }}>
        <div className="intake-grid">
          <div className="surface compare-input">
            <div className="panel-heading"><span className="version-label">01</span><div><label htmlFor="original-text">Original (v1)</label><p>{original.title ?? 'Paste the first draft or upload a file.'}</p></div></div>
            <textarea id="original-text" rows={7} placeholder="Paste the original agreement…" value={original.text} onChange={(event) => {
              setOriginal({ ...original, text: event.target.value })
              setComparison(undefined)
            }} />
            <FileUpload key={`original-${uploadKey}`} compact label="Upload original" onBusy={setBusyBase} onText={(text, file) => {
              setOriginal({ text, title: file.name })
              setComparison(undefined)
            }} />
          </div>
          <div className="surface compare-input">
            <div className="panel-heading"><span className="version-label">02</span><div><label htmlFor="revised-text">Revised (v2)</label><p>{revised.title ?? 'Paste the updated draft or upload a file.'}</p></div></div>
            <textarea id="revised-text" rows={7} placeholder="Paste the revised agreement…" value={revised.text} onChange={(event) => {
              setRevised({ ...revised, text: event.target.value })
              setComparison(undefined)
            }} />
            <FileUpload key={`revised-${uploadKey}`} compact label="Upload revised" onBusy={setBusyRevised} onText={(text, file) => {
              setRevised({ text, title: file.name })
              setComparison(undefined)
            }} />
          </div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy || !original.text.trim() || !revised.text.trim()}><GitCompare size={17} /> Compare Documents</button>
      </form>
      {comparison && <ComparisonResults report={comparison} />}
    </section>
  )
}
