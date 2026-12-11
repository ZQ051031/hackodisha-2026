import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { samples } from './data/samples'
import { analyzeDocument } from './engine/analyzer'
import { compareDocuments } from './engine/diff'

beforeEach(() => localStorage.clear())
afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function openLease() {
  fireEvent.click(screen.getByRole('button', { name: /Apartment Rental Lease/ }))
  return analyzeDocument(samples[0].text, { title: samples[0].title, source: 'Sample agreement' })
}

test('renders the ClauseLens introduction', () => {
  render(<App />)

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Spot hidden traps in contracts before you sign.')
  expect(screen.getByText('ClauseLens')).toBeVisible()
  expect(screen.getByText('100% Local · Zero Upload')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Analyze Contract' })).toBeDisabled()
})

test('opens a sample and filters real findings by severity and category', () => {
  render(<App />)
  const report = openLease()
  expect(screen.getByRole('heading', { level: 1, name: report.title })).toBeVisible()
  expect(screen.getByLabelText(`Grade ${report.grade}`)).toBeVisible()
  const reader = screen.getByLabelText('Highlighted document')
  expect(reader.textContent?.trim()).toBe(report.text)
  expect(reader.querySelector('mark')?.textContent).toBe(report.findings[0].matchedText)

  const findings = screen.getByRole('tabpanel', { name: /Findings/ })
  fireEvent.click(within(findings).getByRole('button', { name: 'Medium' }))
  expect(within(findings).getByRole('button', { name: 'Exclusive dispute venue' })).toBeVisible()
  expect(within(findings).queryByRole('button', { name: 'Automatic renewal and opt-out' })).not.toBeInTheDocument()
  fireEvent.change(within(findings).getByRole('combobox', { name: 'Filter category' }), { target: { value: 'Money and payments' } })
  expect(within(findings).getByText('No findings match these filters.')).toBeVisible()

  fireEvent.click(within(reader).getByRole('button', { name: /automatically renews/i }))
  expect(within(findings).getByRole('button', { name: 'Automatic renewal and opt-out' })).toHaveAttribute('aria-pressed', 'true')
  expect(reader.querySelector('mark[data-active="true"]')?.textContent).toMatch(/automatically renews/i)
})

test('splits genuine overlapping excerpts without duplicating text and activates the matching marks', () => {
  render(<App />)
  const text = 'Landlord may terminate the lock-in period without prior notice.'
  fireEvent.change(screen.getByLabelText('Contract text'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Analyze Contract' }))
  const reader = screen.getByLabelText('Highlighted document')
  expect(reader.textContent?.trim()).toBe(text)
  expect([...reader.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
    'may terminate the ', 'lock-in period', ' without prior notice',
  ])
  fireEvent.click(screen.getByRole('button', { name: 'Lock-in or early exit charge' }))
  expect(reader.querySelector('mark[data-active="true"]')).toHaveTextContent('lock-in period')
  fireEvent.click(within(reader).getByRole('button', { name: 'lock-in period' }))
  expect(screen.getByRole('button', { name: 'Termination without notice' })).toHaveAttribute('aria-pressed', 'true')
})

test('creates an editable negotiation email from only the checked findings and copies it', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  render(<App />)
  const report = openLease()
  const deposit = report.findings.find(({ ruleId }) => ruleId === 'deposit-forfeiture')!
  const renew = report.findings.find(({ ruleId }) => ruleId === 'auto-renewal')!
  fireEvent.click(screen.getByRole('checkbox', { name: `Include ${deposit.title} in negotiation email` }))
  fireEvent.click(screen.getByRole('tab', { name: /Negotiation Email/ }))
  const textarea = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Email draft' })
  expect(textarea.value).toContain(deposit.suggestedRedline)
  expect(textarea.value).not.toContain(renew.suggestedRedline)
  fireEvent.change(textarea, { target: { value: 'Hi, can we discuss the deposit?' } })
  fireEvent.click(screen.getByRole('button', { name: 'Copy Email' }))
  await waitFor(() => expect(writeText).toHaveBeenCalledWith('Hi, can we discuss the deposit?'))
  expect(await screen.findByText('Copied.')).toBeVisible()
})

test('loads the real sample comparison and can run a fresh comparison on edited text', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Compare Versions' }))
  expect(screen.getByRole('button', { name: 'Compare Documents' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: /Load Sample Comparison/ }))
  const [, , , revision] = samples
  const comparison = compareDocuments(samples[0].text, revision.text)
  expect(screen.getByRole('heading', { name: 'Risk Score Delta' })).toBeVisible()
  expect(screen.getByText(`${comparison.riskScoreDelta} pts`)).toBeVisible()
  const results = screen.getByRole('region', { name: 'Risk Score Delta' })
  expect(within(results).getByRole('heading', { name: /Resolved/ })).toBeVisible()
  expect(within(results).getByRole('heading', { name: /Introduced/ })).toBeVisible()
  expect(within(results).getByRole('heading', { name: /Persisting/ })).toBeVisible()
  expect(within(results).getByText('Security deposit forfeiture')).toBeVisible()
  expect(within(results).getByText('Mandatory arbitration or class action waiver')).toBeVisible()
  const diff = screen.getByLabelText('Line-by-line changes')
  expect(diff.querySelectorAll('tr.diff-removed').length).toBeGreaterThan(0)
  expect(diff.querySelectorAll('tr.diff-added').length).toBeGreaterThan(0)

  fireEvent.change(screen.getByLabelText('Original (v1)'), { target: { value: 'The deposit is non-refundable.' } })
  fireEvent.change(screen.getByLabelText('Revised (v2)'), { target: { value: 'The deposit is refundable.' } })
  expect(screen.queryByRole('heading', { name: 'Risk Score Delta' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Compare Documents' }))
  expect(within(screen.getByLabelText('Line-by-line changes')).getByText('The deposit is refundable.')).toBeVisible()
  expect(screen.getByText('No introduced findings.')).toBeVisible()
})

test('saves history across reloads and can reopen and delete a report', () => {
  const app = render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /History/ }))
  expect(screen.getByText('No reviews saved yet')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Analyze a document' }))
  const report = openLease()
  expect(JSON.parse(localStorage.getItem('clauselens_history_v1')!)).toHaveLength(1)
  app.unmount()
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /History/ }))
  expect(screen.getByText(`${report.riskScore}/100 risk score`, { exact: false })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: `Reopen ${report.title}` }))
  expect(screen.getByRole('heading', { level: 1, name: report.title })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /History/ }))
  fireEvent.click(screen.getByRole('button', { name: `Delete ${report.title}` }))
  expect(screen.getByText('No reviews saved yet')).toBeVisible()
  expect(localStorage.getItem('clauselens_history_v1')).toBe('[]')
})

test('extracts a dropped text contract and gives feedback for unsupported files', async () => {
  render(<App />)
  const upload = screen.getByLabelText('Upload contract file')
  fireEvent.change(upload, { target: { files: [new File(['image'], 'contract.png')] } })
  expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported file type')
  const text = 'Rent is ₹900 and automatically renews every year.'
  fireEvent.drop(screen.getByText('Drop a contract here').parentElement!, { dataTransfer: { files: [new File([text], 'my-lease.txt')] } })
  expect(await screen.findByText('Loaded my-lease.txt')).toBeVisible()
  expect(screen.getByLabelText('Contract text')).toHaveValue(text)
  fireEvent.click(screen.getByRole('button', { name: 'Analyze Contract' }))
  expect(screen.getByRole('heading', { level: 1, name: 'my-lease' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Automatic renewal and opt-out' })).toBeVisible()
})

test('persists the dark mode setting and restores light mode', () => {
  const app = render(<App />)
  expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  app.unmount()
  render(<App />)
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'light')
})

test('exports the active report as Markdown and JSON downloads', async () => {
  const createObjectURL = vi.fn((_: Blob) => 'blob:clauselens-test')
  const captured: string[] = []
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = createObjectURL
    static revokeObjectURL = vi.fn()
  })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    captured.push(this.download)
  })
  render(<App />)
  const report = openLease()
  for (const format of ['Markdown', 'JSON']) {
    fireEvent.click(screen.getByText('Export', { exact: true }))
    fireEvent.click(screen.getByRole('button', { name: `Export ${format}` }))
  }
  expect(captured).toEqual(['apartment-rental-lease-review.md', 'apartment-rental-lease-review.json'])
  expect(await createObjectURL.mock.calls[0][0].text()).toContain(`# ClauseLens review: ${report.title}`)
  expect(JSON.parse(await createObjectURL.mock.calls[1][0].text())).toMatchObject({ title: report.title, riskScore: report.riskScore })
})
