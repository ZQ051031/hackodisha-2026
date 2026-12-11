import { expect, test } from 'vitest'
import { analyzeDocument } from './analyzer'
import { exportReportJson, exportReportMarkdown, generateNegotiationEmail } from './export'

const report = analyzeDocument('The security deposit is non-refundable.\n\nWe may increase rent without notice. Rent is ₹10,000.', {
  title: 'Apartment [example]',
  source: 'example.txt',
})

test('drafts an editable message for all or exactly the selected findings', () => {
  const [deposit, rent] = report.findings
  const selected = generateNegotiationEmail(report, [rent.id, rent.id, 'unknown-id'])
  expect(selected).toContain('Subject: Proposed revisions to Apartment [example]')
  expect(selected).toContain(rent.suggestedRedline)
  expect(selected).not.toContain(deposit.suggestedRedline)
  expect(generateNegotiationEmail(report)).toContain(deposit.suggestedRedline)
  expect(generateNegotiationEmail(report, [])).not.toContain('Proposed revision:')
})

test('exports a review with exact source excerpts and a lossless JSON report', () => {
  const markdown = exportReportMarkdown(report)
  expect(markdown).toContain('# ClauseLens review: Apartment \\[example\\]')
  expect(markdown).toContain('> The security deposit is non\\-refundable\\.')
  expect(markdown).toContain('**amount:** ₹10,000')
  expect(markdown).toContain('not legal advice')
  expect(JSON.parse(exportReportJson(report))).toEqual(report)
})

test('renders explicit empty outputs without implying that an agreement is safe', () => {
  const empty = analyzeDocument('')
  expect(exportReportMarkdown(empty)).toContain('No configured risk rules matched this text.')
  expect(exportReportMarkdown(empty)).toContain('No key terms extracted.')
  expect(generateNegotiationEmail(empty)).toContain('don’t have any specific revisions')
})
