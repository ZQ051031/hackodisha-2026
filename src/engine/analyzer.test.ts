import { expect, test } from 'vitest'
import { samples } from '../data/samples'
import { analyzeDocument, extractKeyTerms, segmentClauses } from './analyzer'
import { rules } from './rules'

const examples = [
  ['ip-overreach', 'Employee assigns all inventions, including those made outside working hours.'],
  ['non-compete', 'Contractor shall not work for a competitor for one year.'],
  ['non-solicitation', 'Employee must not solicit customers of the company.'],
  ['auto-renewal', 'The lease automatically renews annually.'],
  ['early-termination', 'Early termination requires a charge equal to three months of rent.'],
  ['deposit-forfeiture', 'Your security deposit is non-refundable.'],
  ['unilateral-changes', 'The platform may change pricing at any time.'],
  ['asymmetric-termination', 'The employer may terminate the appointment without notice.'],
  ['unlimited-liability', 'You agree to indemnify Client for any and all claims, regardless of fault.'],
  ['liability-cap', 'Provider’s liability is limited to the fees paid in the previous month.'],
  ['mandatory-arbitration', 'You waive your right to participate in any class action.'],
  ['exclusive-jurisdiction', 'The courts of Mumbai shall have exclusive jurisdiction.'],
  ['late-fee-compounding', 'Late interest of 2.5% per month applies.'],
  ['unpaid-overtime', 'Additional hours are unpaid.'],
  ['perpetual-confidentiality', 'All confidentiality obligations continue indefinitely.'],
  ['monitoring-content-license', 'You grant us a perpetual license to your content.'],
  ['delayed-payment', 'Invoices are payable Net-60 from receipt.'],
  ['moral-rights-portfolio', 'You may not display the deliverables in your portfolio.'],
] as const

test('has 18 distinct documented rules with a positive example for each', () => {
  expect(new Set(rules.map(({ id }) => id))).toEqual(new Set(examples.map(([id]) => id)))
  expect(rules).toHaveLength(18)
  for (const rule of rules) {
    expect(rule.patterns.length).toBeGreaterThan(0)
    expect([rule.summary, rule.whyItMatters, rule.suggestedRedline, rule.negotiationTip].every(Boolean)).toBe(true)
  }
})

test.each(examples)('flags %s with pinpoint source evidence', (ruleId, text) => {
  const report = analyzeDocument(text)
  const finding = report.findings.find((item) => item.ruleId === ruleId)
  expect(finding).toBeDefined()
  expect(text.slice(finding!.startOffset, finding!.endOffset)).toBe(finding!.matchedText)
  expect(finding!.clauseId).toBe(report.clauses[0].id)
})

test('preserves offsets and wrapped lines across mixed newlines, blanks, and emoji', () => {
  const text = '  📄 Agreement\r\n\r\n  1. Renewal\r\nTenant automatically renews unless\r\nwritten notice is sent.  \r2. Rent\nUSD 700 is due.'
  const clauses = segmentClauses(text)
  expect(clauses.map((clause) => clause.text)).toEqual([
    '📄 Agreement', '1. Renewal\r\nTenant automatically renews unless\r\nwritten notice is sent.', '2. Rent\nUSD 700 is due.',
  ])
  for (const clause of clauses) expect(text.slice(clause.startOffset, clause.endOffset)).toBe(clause.text)
  const [finding] = analyzeDocument(text).findings
  expect(finding.startOffset).toBe(text.indexOf('automatically'))
  expect(text.slice(finding.startOffset, finding.endOffset)).toBe(finding.matchedText)
})

test('extracts currencies, durations, percentages and legally distinct venues in source order', () => {
  const text = '₹1,25,000, $500.40; € 9; £70; INR 4,200; 12 USD. 30 business days, two years, 12-month; 0.5%. Laws of the State of New York and courts in New York shall apply.'
  const terms = extractKeyTerms(text)
  expect(terms.map(({ type, value }) => [type, value])).toEqual([
    ['amount', '₹1,25,000'], ['amount', '$500.40'], ['amount', '€ 9'], ['amount', '£70'], ['amount', 'INR 4,200'], ['amount', '12 USD'],
    ['duration', '30 business days'], ['duration', 'two years'], ['duration', '12-month'], ['percentage', '0.5%'],
    ['governing-law', 'the State of New York'], ['jurisdiction', 'New York'],
  ])
  for (const term of terms) expect(text.slice(term.startOffset, term.endOffset)).toBe(term.text)
})

test('returns an explicit empty A report and does not flag common protective language', () => {
  expect(analyzeDocument(' \r\n\t')).toMatchObject({ title: 'Untitled agreement', riskScore: 0, grade: 'A', clauses: [], findings: [], keyTerms: [] })
  const text = 'There is no automatic renewal unless both parties sign. No binding arbitration is required. A non-exclusive jurisdiction applies. Simple interest is 0.5% per month.'
  expect(analyzeDocument(text).findings).toEqual([])
  expect(analyzeDocument('The security deposit will not be forfeited. Early termination does not incur a penalty.').findings).toEqual([])
})

test('extracts a venue named without reference to a court', () => {
  expect(extractKeyTerms('The agreement is subject to the exclusive jurisdiction of Delhi.')).toMatchObject([
    { type: 'jurisdiction', value: 'Delhi' },
  ])
})

test('weights severity, reduces the effect of repeating a clause, and stays within bounds', () => {
  const risk = (text: string) => analyzeDocument(text).riskScore
  expect(risk(examples[8][1])).toBeGreaterThan(risk(examples[1][1]))
  const repeated = Array.from({ length: 25 }, () => examples[1][1]).join('\n\n')
  expect(risk(repeated)).toBeGreaterThan(risk(examples[1][1]))
  expect(risk(repeated)).toBeLessThan(risk(examples[1][1] + '\n\n' + examples[2][1] + '\n\n' + examples[3][1]))
  const report = analyzeDocument(examples.map(([, line]) => line).join('\n\n'), { title: '  Example  ', source: 'example.txt' })
  expect(report).toMatchObject({ title: 'Example', source: 'example.txt', grade: 'F' })
  expect(report.riskScore).toBeLessThanOrEqual(100)
  expect(Object.values(report.severityCounts).reduce((sum, count) => sum + count, 0)).toBe(report.findings.length)
})

test('all sample agreements have substantive text and detect their advertised risks', () => {
  const [lease, internship, freelance, revised] = samples.map((sample) => analyzeDocument(sample.text, sample))
  for (const report of [lease, internship, freelance, revised]) expect(report.text.length).toBeGreaterThan(2_000)
  expect(lease.findings.map(({ ruleId }) => ruleId)).toContain('auto-renewal')
  expect(internship.findings.map(({ ruleId }) => ruleId)).toContain('ip-overreach')
  expect(freelance.findings.map(({ ruleId }) => ruleId)).toEqual(expect.arrayContaining(['delayed-payment', 'unlimited-liability', 'liability-cap']))
  expect(revised.riskScore).toBeLessThan(lease.riskScore)
})
