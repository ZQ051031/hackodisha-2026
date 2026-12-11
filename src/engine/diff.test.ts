import { expect, test } from 'vitest'
import { samples } from '../data/samples'
import { compareDocuments } from './diff'

test('selects a longest common subsequence even with reordered and repeated lines', () => {
  const base = 'intro\nA\nB\nA\nC\nend'
  const revised = 'intro\nB\nA\nD\nC\nend'
  const { segments } = compareDocuments(base, revised, 'Original', 'Revision')
  expect(segments.filter(({ type }) => type === 'equal').flatMap(({ lines }) => lines)).toEqual(['intro', 'B', 'A', 'C', 'end'])
  expect(segments.filter(({ type }) => type !== 'added').flatMap(({ lines }) => lines).join('\n')).toBe(base)
  expect(segments.filter(({ type }) => type !== 'removed').flatMap(({ lines }) => lines).join('\n')).toBe(revised)
})

test('classifies the sample revision and uses revised-source offsets for persisting findings', () => {
  const base = samples[0]
  const revised = samples[3]
  const report = compareDocuments(base.text, revised.text, base.title, revised.title)
  expect(report.baseReport.title).toBe(base.title)
  expect(report.revisedReport.title).toBe(revised.title)
  expect(report.riskScoreDelta).toBe(report.revisedReport.riskScore - report.baseReport.riskScore)
  expect(report.riskScoreDelta).toBeLessThan(0)
  expect(report.resolvedFindings.map(({ ruleId }) => ruleId)).toEqual(expect.arrayContaining(['auto-renewal', 'deposit-forfeiture', 'late-fee-compounding']))
  expect(report.introducedFindings.map(({ ruleId }) => ruleId)).toEqual(['mandatory-arbitration'])
  expect(report.persistingFindings.map(({ ruleId }) => ruleId)).toEqual(['exclusive-jurisdiction'])
  const [finding] = report.persistingFindings
  expect(revised.text.slice(finding.startOffset, finding.endOffset)).toBe(finding.matchedText)
})

test('keeps identical repeated findings one-to-one and resolves only the deleted occurrence', () => {
  const first = 'Venue A. The courts in Mumbai have exclusive jurisdiction.'
  const second = 'Venue B. The courts in Delhi have exclusive jurisdiction.'
  const report = compareDocuments(first + '\n\n' + second, second)
  expect(report.resolvedFindings).toHaveLength(1)
  expect(report.persistingFindings).toHaveLength(1)
  expect(report.resolvedFindings[0].clauseId).toBe('clause-1')
})

test('handles empty and newline-only versions without inventing edits', () => {
  expect(compareDocuments('', '').segments).toEqual([])
  expect(compareDocuments('', 'hello').segments).toEqual([{ type: 'added', lines: ['hello'] }])
  expect(compareDocuments('hello', '').segments).toEqual([{ type: 'removed', lines: ['hello'] }])
  expect(compareDocuments('a\r\nb', 'a\nb').segments).toEqual([{ type: 'equal', lines: ['a', 'b'] }])
})
