import { analyzeDocument } from './analyzer'
import type { AnalysisReport, ComparisonReport, DiffSegment, Finding } from './types'

type LineMatch = [baseIndex: number, revisedIndex: number]

function lcsLengths(
  base: string[], start: number, end: number,
  revised: string[], revisedStart: number, revisedEnd: number,
  reverse: boolean,
): Uint32Array {
  const width = revisedEnd - revisedStart
  const lengths = new Uint32Array(width + 1)

  for (let i = 0; i < end - start; i++) {
    const line = base[reverse ? end - i - 1 : start + i]
    let diagonal = 0
    for (let j = 1; j <= width; j++) {
      const above = lengths[j]
      const other = revised[reverse ? revisedEnd - j : revisedStart + j - 1]
      lengths[j] = line === other ? diagonal + 1 : Math.max(above, lengths[j - 1])
      diagonal = above
    }
  }
  return lengths
}

function findSplit(base: string[], start: number, middle: number, end: number, revised: string[], lo: number, hi: number) {
  const left = lcsLengths(base, start, middle, revised, lo, hi, false)
  const right = lcsLengths(base, middle, end, revised, lo, hi, true)
  let split = 0
  let best = -1
  for (let i = 0; i <= hi - lo; i++) {
    const score = left[i] + right[hi - lo - i]
    if (score <= best) continue
    split = i
    best = score
  }
  return lo + split
}

function collectLcs(
  base: string[], start: number, end: number,
  revised: string[], lo: number, hi: number, matches: LineMatch[],
) {
  while (start < end && lo < hi && base[start] === revised[lo]) {
    matches.push([start++, lo++])
  }

  let suffix = 0
  while (start < end - suffix && lo < hi - suffix && base[end - suffix - 1] === revised[hi - suffix - 1]) suffix++
  const baseEnd = end - suffix
  const revisedEnd = hi - suffix

  if (start < baseEnd && lo < revisedEnd) {
    if (baseEnd - start === 1) {
      for (let j = lo; j < revisedEnd; j++) {
        if (base[start] !== revised[j]) continue
        matches.push([start, j])
        break
      }
    } else {
      const middle = start + Math.floor((baseEnd - start) / 2)
      const split = findSplit(base, start, middle, baseEnd, revised, lo, revisedEnd)
      collectLcs(base, start, middle, revised, lo, split, matches)
      collectLcs(base, middle, baseEnd, revised, split, revisedEnd, matches)
    }
  }
  for (let j = 0; j < suffix; j++) matches.push([baseEnd + j, revisedEnd + j])
}

function diffLines(baseText: string, revisedText: string): DiffSegment[] {
  const base = baseText ? baseText.split(/\r\n|\r|\n/) : []
  const revised = revisedText ? revisedText.split(/\r\n|\r|\n/) : []
  const matches: LineMatch[] = []
  collectLcs(base, 0, base.length, revised, 0, revised.length, matches)
  const segments: DiffSegment[] = []

  function append(type: DiffSegment['type'], lines: string[], start: number, end: number) {
    if (start === end) return
    const last = segments.at(-1)
    if (last?.type === type) {
      for (let i = start; i < end; i++) last.lines.push(lines[i])
    } else {
      segments.push({ type, lines: lines.slice(start, end) })
    }
  }

  let fromBase = 0
  let fromRevised = 0
  for (const [baseIndex, revisedIndex] of matches) {
    append('removed', base, fromBase, baseIndex)
    append('added', revised, fromRevised, revisedIndex)
    append('equal', base, baseIndex, baseIndex + 1)
    fromBase = baseIndex + 1
    fromRevised = revisedIndex + 1
  }
  append('removed', base, fromBase, base.length)
  append('added', revised, fromRevised, revised.length)
  return segments
}

function diffFindings(base: AnalysisReport, revised: AnalysisReport) {
  const clauseSignatures = (report: AnalysisReport) => new Map(report.clauses.map(({ id, text }) =>
    [id, text.replace(/^\d+(?:\.\d+)*[.)]?\s+/, '').replace(/\s+/g, ' ').toLowerCase()],
  ))
  const baseSignatures = clauseSignatures(base)
  const revisedSignatures = clauseSignatures(revised)
  const existing = new Map<string, Finding[]>()
  for (const finding of base.findings) {
    const list = existing.get(finding.ruleId) ?? []
    list.push(finding)
    existing.set(finding.ruleId, list)
  }

  const matchedBase = new Set<string>()
  const matchedRevision = new Set<string>()
  function matchRevision(requireSameClause: boolean) {
    for (const finding of revised.findings) {
      if (matchedRevision.has(finding.id)) continue
      const prior = existing.get(finding.ruleId)?.find((candidate) =>
        !matchedBase.has(candidate.id) &&
        (!requireSameClause || baseSignatures.get(candidate.clauseId) === revisedSignatures.get(finding.clauseId)),
      )
      if (!prior) continue
      matchedBase.add(prior.id)
      matchedRevision.add(finding.id)
    }
  }
  matchRevision(true)
  matchRevision(false)

  return {
    resolvedFindings: base.findings.filter(({ id }) => !matchedBase.has(id)),
    introducedFindings: revised.findings.filter(({ id }) => !matchedRevision.has(id)),
    persistingFindings: revised.findings.filter(({ id }) => matchedRevision.has(id)),
  }
}

export function compareDocuments(
  baseText: string, revisedText: string, baseTitle = 'Original agreement', revisedTitle = 'Revised agreement',
): ComparisonReport {
  const baseReport = analyzeDocument(baseText, { title: baseTitle })
  const revisedReport = analyzeDocument(revisedText, { title: revisedTitle })
  return {
    baseReport,
    revisedReport,
    segments: diffLines(baseText, revisedText),
    riskScoreDelta: revisedReport.riskScore - baseReport.riskScore,
    ...diffFindings(baseReport, revisedReport),
  }
}
