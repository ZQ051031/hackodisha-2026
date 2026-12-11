import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, Download, FileSearch, GitCompare, History, Moon, ScanLine, ShieldCheck, Sun, Trash2 } from 'lucide-react'
import { AnalyzeInput } from './components/AnalyzeInput'
import { CompareView } from './components/CompareView'
import { ReportWorkspace } from './components/ReportWorkspace'
import { analyzeDocument } from './engine/analyzer'
import { exportReportJson, exportReportMarkdown } from './engine/export'
import type { AnalysisOptions, AnalysisReport } from './engine/types'

type View = 'analyze' | 'compare' | 'history'
type Theme = 'light' | 'dark'
type HistoryEntry = { id: string; date: string; report: AnalysisReport }

const historyKey = 'clauselens_history_v1'
const themeKey = 'clauselens_theme_v1'

function readHistory(): HistoryEntry[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]')
    if (!Array.isArray(saved)) return []
    return saved.filter((item): item is HistoryEntry => {
      const report = item?.report
      return typeof item?.id === 'string' && Number.isFinite(Date.parse(item.date)) &&
        typeof report?.title === 'string' && typeof report.text === 'string' &&
        typeof report.riskScore === 'number' && /^[A-F]$/.test(report.grade) &&
        Array.isArray(report.clauses) && Array.isArray(report.findings) && Array.isArray(report.keyTerms) &&
        report.severityCounts != null
    })
  } catch {
    return []
  }
}

function readTheme(): Theme {
  try {
    return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function downloadReport(report: AnalysisReport, format: 'md' | 'json') {
  const markdown = format === 'md'
  const body = markdown ? exportReportMarkdown(report) : exportReportJson(report)
  const blob = new Blob([body], { type: markdown ? 'text/markdown;charset=utf-8' : 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const name = report.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'clauselens'
  link.href = url
  link.download = `${name}-review.${format}`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function HistoryView({ entries, onOpen, onDelete, onAnalyze }: {
  entries: HistoryEntry[]
  onOpen: (entry: HistoryEntry) => void
  onDelete: (id: string) => void
  onAnalyze: () => void
}) {
  const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <section>
      <div className="page-intro">
        <p className="eyebrow"><History size={16} /> PRIVATE WORKSPACE</p>
        <h1>Review history<span className="title-dot">.</span></h1>
        <p>Reports are saved in this browser. Reopen a review or delete it from this device.</p>
      </div>
      {entries.length ? (
        <ul className="history-list surface">
          {entries.map((entry) => (
            <li key={entry.id} className="history-row">
              <span className="grade" title={`Grade ${entry.report.grade}`}>{entry.report.grade}</span>
              <div className="history-name">
                <h2>{entry.report.title}</h2>
                <p><time dateTime={entry.date}>{formatter.format(new Date(entry.date))}</time><span aria-hidden="true"> · </span>{entry.report.riskScore}/100 risk score</p>
              </div>
              <button type="button" className="btn btn-secondary" aria-label={`Reopen ${entry.report.title}`} onClick={() => onOpen(entry)}>Reopen <ArrowUpRight size={16} /></button>
              <button type="button" className="btn btn-icon delete-btn" aria-label={`Delete ${entry.report.title}`} onClick={() => onDelete(entry.id)}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="surface empty-state">
          <span className="icon-tile"><History size={22} /></span>
          <h2>No reviews saved yet</h2>
          <p>Your analyzed contracts will appear here.</p>
          <button type="button" className="btn btn-primary" onClick={onAnalyze}>Analyze a document</button>
        </div>
      )}
    </section>
  )
}

export default function App() {
  const [view, setView] = useState<View>('analyze')
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [entries, setEntries] = useState<HistoryEntry[]>(readHistory)
  const [active, setActive] = useState<HistoryEntry | null>(null)
  const [storageError, setStorageError] = useState(false)
  const [compareVisited, setCompareVisited] = useState(false)
  const exportMenu = useRef<HTMLDetailsElement>(null)
  const workspace = useRef<HTMLElement>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem(themeKey, theme) } catch { /* Theme still applies for this session. */ }
  }, [theme])

  function navigate(next: View) {
    if (next === 'compare') setCompareVisited(true)
    setView(next)
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0
    workspace.current?.focus({ preventScroll: true })
  }

  function saveHistory(next: HistoryEntry[]) {
    setEntries(next)
    try {
      localStorage.setItem(historyKey, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  function openReview(entry: HistoryEntry) {
    setActive(entry)
    navigate('analyze')
  }

  function runAnalysis(text: string, options?: AnalysisOptions) {
    const entry = { id: crypto.randomUUID(), date: new Date().toISOString(), report: analyzeDocument(text, options) }
    saveHistory([entry, ...entries])
    openReview(entry)
  }

  const navItems = [
    { id: 'analyze', label: 'Analyze', icon: FileSearch },
    { id: 'compare', label: 'Compare Versions', icon: GitCompare },
    { id: 'history', label: 'History', icon: History },
  ] as const
  const report = view === 'analyze' ? active?.report : undefined

  return (
    <>
      <a href="#workspace" className="skip-link">Skip to workspace</a>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand-group">
            <button type="button" className="brand" onClick={() => navigate('analyze')}>
              <span className="brand-icon"><ScanLine size={23} strokeWidth={2.3} /></span>
              <span>ClauseLens</span>
            </button>
            <span className="privacy-badge"><ShieldCheck size={14} /> 100% Local · Zero Upload</span>
          </div>
          <nav className="top-nav" aria-label="Workspace">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button type="button" key={id} className="nav-item" aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}>
                <Icon size={16} aria-hidden="true" /> {label}
                {id === 'history' && <span className="nav-count" aria-label={`${entries.length} saved reviews`}>{entries.length}</span>}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            {report && (
              <details ref={exportMenu} className="export-menu">
                <summary className="btn btn-secondary"><Download size={16} /> <span>Export</span><ChevronDown size={14} /></summary>
                <div className="export-options">
                  {(['md', 'json'] as const).map((format) => (
                    <button type="button" key={format} onClick={() => {
                      downloadReport(report, format)
                      if (exportMenu.current) exportMenu.current.open = false
                      exportMenu.current?.querySelector('summary')?.focus()
                    }}>{format === 'md' ? 'Export Markdown' : 'Export JSON'}</button>
                  ))}
                </div>
              </details>
            )}
            <button type="button" className="btn btn-icon theme-btn" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            </button>
          </div>
        </div>
      </header>

      <main className="layout" id="workspace" ref={workspace} tabIndex={-1}>
        {storageError && <p className="status-error" role="alert">Could not save history to this browser. Changes are available for this session only.</p>}
        <div hidden={view !== 'analyze'}>
          {active
            ? <ReportWorkspace key={active.id} report={active.report} onNew={() => { setActive(null); navigate('analyze') }} />
            : <AnalyzeInput onAnalyze={runAnalysis} />}
        </div>
        {compareVisited && <div hidden={view !== 'compare'}><CompareView /></div>}
        {view === 'history' && <HistoryView entries={entries} onOpen={openReview} onDelete={(id) => {
          saveHistory(entries.filter((entry) => entry.id !== id))
          if (active?.id === id) setActive(null)
        }} onAnalyze={() => navigate('analyze')} />}
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <p><ShieldCheck size={16} /> Processed on this device. No uploads or accounts.</p>
          <p>Review aid only. Not legal advice.</p>
        </div>
      </footer>
    </>
  )
}
