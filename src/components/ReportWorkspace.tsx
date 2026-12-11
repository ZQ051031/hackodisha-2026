import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Check, ChevronDown, Clock3, FilePlus, Hash, ListFilter, Mail, ScanLine, ShieldCheck } from 'lucide-react'
import { generateNegotiationEmail } from '../engine/export'
import type { AnalysisReport, Finding, RiskCategory, Severity, TermType } from '../engine/types'
import { CopyButton, SeverityBadge, severityLabels, severityOrder } from './reportShared'

type Panel = 'findings' | 'email'
const termLabels: Record<TermType, string> = {
  amount: 'Amount', duration: 'Duration', percentage: 'Rate', 'governing-law': 'Governing law', jurisdiction: 'Jurisdiction',
}

function RiskSummary({ report, onNew }: { report: AnalysisReport; onNew: () => void }) {
  const words = report.text.trim() ? report.text.trim().split(/\s+/u).length : 0
  const categories = new Map<RiskCategory, number>()
  for (const finding of report.findings) categories.set(finding.category, (categories.get(finding.category) ?? 0) + 1)
  const breakdown = [...categories].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const displaySeverities = severityOrder.filter((severity) => severity !== 'critical' || report.severityCounts.critical > 0)
  const gradeTone = report.grade === 'A' ? 'low' : report.grade <= 'C' ? 'medium' : 'high'

  return (
    <section className="report-heading-section">
      <div className="report-title-row">
        <div>
          <p className="eyebrow"><ScanLine size={16} /> CONTRACT REVIEW</p>
          <h1>{report.title}</h1>
          <p className="report-meta"><span><Hash size={14} /> {words.toLocaleString()} words</span><span><Clock3 size={14} /> {Math.max(1, Math.ceil(words / 225))} min read</span>{report.source && <span className="report-source">{report.source}</span>}</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onNew}><FilePlus size={17} /> New Document</button>
      </div>
      <div className="surface risk-summary" aria-label="Risk summary">
        <div className={`score-block tone-${gradeTone}`}>
          <div className="score-ring">
            <svg viewBox="0 0 104 104" aria-hidden="true">
              <circle className="ring-track" cx="52" cy="52" r="44" />
              <circle className="ring-fill" cx="52" cy="52" r="44" pathLength="100" strokeDasharray={`${report.riskScore} 100`} />
            </svg>
            <div className="score-number"><strong>{report.riskScore}</strong><span>/ 100</span></div>
          </div>
          <div className="score-explainer">
            <span className="eyebrow">RISK SCORE</span>
            <span className="grade grade-large" aria-label={`Grade ${report.grade}`}>{report.grade}</span>
            <span className="muted">Risk signals, not a legal judgment.</span>
          </div>
        </div>
        <div className="summary-column">
          <p className="eyebrow">FINDINGS BY SEVERITY</p>
          <div className="severity-counts">
            {displaySeverities.map((severity) => (
              <span className={`severity-count tone-${severity}`} key={severity}>
                <strong>{report.severityCounts[severity]}</strong><span>{severityLabels[severity]}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="summary-column category-summary">
          <p className="eyebrow">CATEGORY BREAKDOWN</p>
          {breakdown.length === 0 && <p className="muted">No matched categories.</p>}
          {breakdown.map(([category, count]) => (
            <div className="category-row" key={category}>
              <span>{category}</span><span className="bar-track" aria-hidden="true"><span style={{ width: `${count / breakdown[0][1] * 100}%` }} /></span><strong>{count}</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function KeyTerms({ report }: { report: AnalysisReport }) {
  const seen = new Set<string>()
  const terms = report.keyTerms.filter((term) => {
    const signature = `${term.type}:${term.value.toLowerCase()}`
    if (seen.has(signature)) return false
    seen.add(signature)
    return true
  })
  return (
    <section className="surface key-terms" aria-label="Key terms">
      <h2 className="eyebrow"><Hash size={15} /> KEY TERMS</h2>
      {terms.length > 0 ? (
        <ul>{terms.map((term) => <li className={`term-chip term-${term.type}`} key={`${term.type}:${term.startOffset}`}><span>{termLabels[term.type]}</span> {term.value}</li>)}</ul>
      ) : <p className="muted">No amounts, durations, rates, or jurisdictions detected.</p>}
    </section>
  )
}

function getReaderSegments(text: string, findings: Finding[]) {
  const boundaries = new Map<number, { starts: Finding[]; ends: Finding[] }>()
  function at(offset: number) {
    const boundary = boundaries.get(offset) ?? { starts: [], ends: [] }
    boundaries.set(offset, boundary)
    return boundary
  }
  at(0)
  at(text.length)
  for (const finding of findings) {
    at(finding.startOffset).starts.push(finding)
    at(finding.endOffset).ends.push(finding)
  }
  const offsets = [...boundaries.keys()].sort((a, b) => a - b)
  const active = new Set<Finding>()
  return offsets.slice(0, -1).map((offset, index) => {
    const boundary = at(offset)
    for (const finding of boundary.ends) active.delete(finding)
    for (const finding of boundary.starts) active.add(finding)
    return {
      offset,
      text: text.slice(offset, offsets[index + 1]),
      findings: [...active].sort((a, b) => severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity)),
    }
  })
}

function FindingsCard({ finding, checked, active, onSelect, onToggle }: {
  finding: Finding
  checked: boolean
  active: boolean
  onSelect: () => void
  onToggle: () => void
}) {
  return (
    <article id={`finding-${finding.id}`} className={`finding-card tone-${finding.severity}${active ? ' active-finding' : ''}`}>
      <div className="finding-labels"><SeverityBadge severity={finding.severity} /><span>{finding.category}</span></div>
      <h3><button type="button" className="finding-link" onClick={onSelect} aria-pressed={active}>{finding.title} <ArrowUpRight size={16} /></button></h3>
      <p>{finding.summary}</p>
      <blockquote>{finding.matchedText}</blockquote>
      <div className="finding-detail"><h4>Why it matters</h4><p>{finding.whyItMatters}</p></div>
      <div className="redline"><h4>Suggested Redline</h4><p>{finding.suggestedRedline}</p><CopyButton text={finding.suggestedRedline} label="Copy Redline" /></div>
      <div className="finding-detail"><h4>Negotiation tip</h4><p>{finding.negotiationTip}</p></div>
      <label className="check-label"><input type="checkbox" checked={checked} onChange={onToggle} aria-label={`Include ${finding.title} in negotiation email`} /> Include in negotiation email</label>
    </article>
  )
}

export function ReportWorkspace({ report, onNew }: { report: AnalysisReport; onNew: () => void }) {
  const [panel, setPanel] = useState<Panel>('findings')
  const [severity, setSeverity] = useState<Severity | 'all'>('all')
  const [category, setCategory] = useState<RiskCategory | 'all'>('all')
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [activeId, setActiveId] = useState<string>()
  const [edit, setEdit] = useState<{ generated: string; text: string }>()
  const documentReader = useRef<HTMLDivElement>(null)
  const reveal = useRef<'mark' | 'card' | undefined>(undefined)
  const categories = [...new Set(report.findings.map((finding) => finding.category))].sort()
  const readerSegments = useMemo(() => getReaderSegments(report.text, report.findings), [report.text, report.findings])
  const filtered = report.findings.filter((finding) =>
    (severity === 'all' || finding.severity === severity) && (category === 'all' || finding.category === category),
  )
  const generated = useMemo(() => generateNegotiationEmail(report, [...selected]), [report, selected])
  const email = edit?.generated === generated ? edit.text : generated

  useEffect(() => {
    if (!activeId || !reveal.current) return
    const target = reveal.current === 'mark'
      ? documentReader.current?.querySelector('mark[data-active="true"]')
      : document.getElementById(`finding-${activeId}`)
    target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    reveal.current = undefined
  }, [activeId, panel, severity, category])

  function showFinding(finding: Finding) {
    if (severity !== 'all' && severity !== finding.severity) setSeverity('all')
    if (category !== 'all' && category !== finding.category) setCategory('all')
    if (activeId === finding.id && panel === 'findings' && filtered.includes(finding)) {
      document.getElementById(`finding-${finding.id}`)?.scrollIntoView?.({ block: 'nearest' })
    } else {
      reveal.current = 'card'
    }
    setActiveId(finding.id)
    setPanel('findings')
  }

  function showHighlight(finding: Finding) {
    if (activeId === finding.id) {
      documentReader.current?.querySelector('mark[data-active="true"]')?.scrollIntoView?.({ block: 'nearest' })
    } else {
      reveal.current = 'mark'
      setActiveId(finding.id)
    }
  }

  return (
    <div>
      <RiskSummary report={report} onNew={onNew} />
      <KeyTerms report={report} />
      <div className="workspace-grid">
        <section className="surface document-panel" aria-labelledby="reader-title">
          <div className="workspace-heading"><span className="icon-tile"><BookOpen size={19} /></span><div><h2 id="reader-title">Document reader</h2><p>Select a highlight to inspect that finding.</p></div></div>
          <div className="reader-scroll" tabIndex={0} aria-label="Highlighted document" ref={documentReader}>
            <div className="document-text">
              {readerSegments.map((segment) => {
                if (!segment.findings.length) return <span key={segment.offset}>{segment.text}</span>
                const selectedIndex = segment.findings.findIndex(({ id }) => id === activeId)
                const current = segment.findings[Math.max(0, selectedIndex)]
                const next = segment.findings[(selectedIndex + 1) % segment.findings.length]
                return (
                  <mark key={segment.offset} role="button" tabIndex={0} className={`tone-${current.severity}`}
                    data-active={selectedIndex >= 0} aria-pressed={selectedIndex >= 0}
                    title={segment.findings.length > 1 ? segment.findings.map(({ title }) => title).join(' · ') : current.title}
                    onClick={() => showFinding(next)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); showFinding(next) }
                    }}>{segment.text}</mark>
                )
              })}
            </div>
          </div>
        </section>
        <section className="surface findings-panel" aria-label="Findings and negotiation">
          <div className="subtabs" role="tablist" aria-label="Review tools" onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            event.preventDefault()
            const next = event.key === 'Home' ? 'findings' : event.key === 'End' ? 'email' : panel === 'email' ? 'findings' : 'email'
            setPanel(next)
            event.currentTarget.querySelector<HTMLButtonElement>(`#tab-${next}`)?.focus()
          }}>
            <button id="tab-findings" role="tab" type="button" aria-selected={panel === 'findings'} aria-controls="panel-findings" tabIndex={panel === 'findings' ? 0 : -1} onClick={() => setPanel('findings')}><ListFilter size={17} /> Findings <span>{report.findings.length}</span></button>
            <button id="tab-email" role="tab" type="button" aria-selected={panel === 'email'} aria-controls="panel-email" tabIndex={panel === 'email' ? 0 : -1} onClick={() => setPanel('email')}><Mail size={17} /> Negotiation Email {selected.size > 0 && <span>{selected.size}</span>}</button>
          </div>
          <div className="panel-body" hidden={panel !== 'findings'} role="tabpanel" id="panel-findings" aria-labelledby="tab-findings">
            {report.findings.length > 0 ? (
              <>
                <div className="filters">
                  <div className="filter-pills" role="group" aria-label="Filter severity">
                    {(['all', ...severityOrder.filter((level) => report.severityCounts[level] > 0)] as const).map((level) => (
                      <button key={level} type="button" className={`filter-pill${level === 'all' ? '' : ` tone-${level}`}`} aria-pressed={severity === level} onClick={() => setSeverity(level)}>
                        {level === 'all' ? 'All' : severityLabels[level]}
                      </button>
                    ))}
                  </div>
                  <div className="select-wrap"><select value={category} aria-label="Filter category" onChange={(event) => setCategory(event.target.value as RiskCategory | 'all')}>
                    <option value="all">All categories</option>
                    {categories.map((item) => <option key={item}>{item}</option>)}
                  </select><ChevronDown size={15} aria-hidden="true" /></div>
                </div>
                <div className="finding-list">
                  {filtered.map((finding) => (
                    <FindingsCard key={finding.id} finding={finding} checked={selected.has(finding.id)} active={activeId === finding.id} onSelect={() => showHighlight(finding)} onToggle={() => {
                      setSelected((current) => {
                        const next = new Set(current)
                        if (next.has(finding.id)) next.delete(finding.id)
                        else next.add(finding.id)
                        return next
                      })
                      setEdit(undefined)
                    }} />
                  ))}
                  {!filtered.length && <p className="inline-empty">No findings match these filters.</p>}
                </div>
              </>
            ) : <div className="inline-empty no-findings"><ShieldCheck size={24} /><h3>No rules matched</h3><p>This does not mean the agreement is risk-free. Review the full wording before signing.</p></div>}
          </div>
          <div className="panel-body email-panel" hidden={panel !== 'email'} role="tabpanel" id="panel-email" aria-labelledby="tab-email">
            <label className="field-label" htmlFor="negotiation-email">Email draft</label>
            <p className="email-hint">{selected.size === 0 ? 'Check findings in the Findings tab to add proposed revisions.' : `${selected.size} selected ${selected.size === 1 ? 'finding' : 'findings'}. Edit this draft before sending. Changing the selection regenerates it.`}</p>
            <textarea id="negotiation-email" rows={17} value={email} onChange={(event) => setEdit({ generated, text: event.target.value })} />
            <div className="email-actions"><CopyButton text={email} label="Copy Email" /><span><Check size={15} /> Nothing is sent automatically.</span></div>
          </div>
        </section>
      </div>
    </div>
  )
}
