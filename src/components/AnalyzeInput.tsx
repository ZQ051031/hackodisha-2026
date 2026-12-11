import { useState } from 'react'
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, ClipboardPaste, CodeXml, FileText, House, LockKeyhole, ScanLine, ShieldCheck, Sparkles } from 'lucide-react'
import { samples } from '../data/samples'
import type { AnalysisOptions } from '../engine/types'
import { FileUpload } from './FileUpload'

const sampleDetails = [
  { label: 'HOUSING', icon: House },
  { label: 'EMPLOYMENT', icon: BriefcaseBusiness },
  { label: 'FREELANCE', icon: CodeXml },
]

export function AnalyzeInput({ onAnalyze }: { onAnalyze: (text: string, options?: AnalysisOptions) => void }) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [source, setSource] = useState<string>()
  const [busy, setBusy] = useState(false)

  return (
    <section>
      <div className="hero">
        <div>
          <p className="eyebrow"><ScanLine size={16} /> THE PRIVATE CONTRACT REVIEWER</p>
          <h1>Spot hidden traps in<br className="hero-break" /> contracts <em>before you sign.</em></h1>
          <p className="hero-description">Turn dense fine print into clear risks, exact excerpts, and suggested wording you can negotiate with.</p>
        </div>
        <aside className="hero-note">
          <span className="hero-note-icon"><ShieldCheck size={25} strokeWidth={1.65} /></span>
          <div>
            <p className="eyebrow">PRIVATE BY DESIGN</p>
            <h2>Your contracts.<br /> Your device.</h2>
            <p>Analysis runs in your browser. Your files never leave this device.</p>
          </div>
        </aside>
      </div>
      <div className="intake-grid">
        <section className="surface intake-panel" aria-labelledby="upload-title">
          <div className="panel-heading">
            <span className="icon-tile"><FileText size={19} /></span>
            <div><h2 id="upload-title">Upload a document</h2><p>Read the text from a file on your device.</p></div>
          </div>
          <FileUpload label="Upload contract file" onBusy={setBusy} onText={(content, file) => {
            setText(content)
            setSource(file.name)
            setTitle((previous) => !previous || (source && previous === source.replace(/\.[^.]+$/, '')) ? file.name.replace(/\.[^.]+$/, '') : previous)
          }} />
          <p className="panel-footnote"><LockKeyhole size={13} /> File extraction happens locally.</p>
        </section>
        <form className="surface intake-panel paste-panel" onSubmit={(event) => {
          event.preventDefault()
          if (text.trim() && !busy) onAnalyze(text, { title, source })
        }}>
          <div className="panel-heading">
            <span className="icon-tile"><ClipboardPaste size={19} /></span>
            <div><h2>Paste contract text</h2><p>Review a full agreement or a single clause.</p></div>
          </div>
          <label className="field-label" htmlFor="contract-title">Document title <span>optional</span></label>
          <input id="contract-title" type="text" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Apartment lease" />
          <label className="field-label" htmlFor="contract-text">Contract text</label>
          <textarea id="contract-text" value={text} onChange={(event) => setText(event.target.value)} placeholder="Paste the agreement or terms you want to review…" rows={5} />
          <button type="submit" className="btn btn-primary analyze-button" disabled={busy || !text.trim()}>Analyze Contract <ArrowRight size={17} /></button>
        </form>
      </div>
      <section className="sample-section" aria-labelledby="samples-title">
        <div className="sample-heading">
          <div><p className="eyebrow"><Sparkles size={16} /> TRY IT IN ONE CLICK</p><h2 id="samples-title">Explore a sample agreement</h2></div>
          <p>Realistic examples. No document needed.</p>
        </div>
        <div className="sample-grid">
          {samples.filter((sample) => !sample.revisedOf).map((sample, index) => {
            const { label, icon: Icon } = sampleDetails[index]
            return (
              <button type="button" key={sample.id} className="surface sample-card" onClick={() => onAnalyze(sample.text, { title: sample.title, source: 'Sample agreement' })}>
                <span className="sample-top"><span className="icon-tile"><Icon size={19} /></span><ArrowUpRight size={19} className="sample-arrow" /></span>
                <span className="eyebrow">{label}</span>
                <strong>{sample.title}</strong>
                <span className="sample-description">{sample.description}</span>
              </button>
            )
          })}
        </div>
      </section>
    </section>
  )
}
