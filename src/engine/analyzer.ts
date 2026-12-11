import { rules } from './rules'
import type { AnalysisOptions, AnalysisReport, Clause, ExtractedTerm, Finding, Severity, TermType } from './types'

const sectionStart = /^\s{0,3}(?:#{1,6}\s+|(?:section|article|clause)\s+\d+\b|\d+(?:\.\d+)*(?:[.)]\s+|\s+(?=[A-Z]))|[-*•]\s+)/i
const severityWeight: Record<Severity, number> = { low: 5, medium: 10, high: 16, critical: 25 }

export function segmentClauses(text: string): Clause[] {
  const clauses: Clause[] = []
  let blockStart: number | undefined
  let blockEnd = 0

  function finishBlock() {
    if (blockStart === undefined) return
    clauses.push({
      id: `clause-${clauses.length + 1}`,
      text: text.slice(blockStart, blockEnd),
      startOffset: blockStart,
      endOffset: blockEnd,
    })
    blockStart = undefined
  }

  for (const match of text.matchAll(/[^\r\n]*(?:\r\n|\r|\n|$)/g)) {
    const line = match[0].replace(/[\r\n]+$/, '')
    if (!line.trim()) {
      finishBlock()
      continue
    }
    if (sectionStart.test(line)) finishBlock()
    blockStart ??= match.index + line.length - line.trimStart().length
    blockEnd = match.index + line.trimEnd().length
  }
  finishBlock()
  return clauses
}

const moneyNumber = String.raw`(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?`
const locationWord = String.raw`(?!(?:and|shall|will|have|has|having|for|with|without|apply|applies|regardless|excluding|except|to|where|which|whose|that|as|in)\b)[\p{L}][\p{L}\p{M}'’-]*`
const location = `${locationWord}(?:[ \\t]+${locationWord}){0,7}`
const termPatterns: ReadonlyArray<{ type: TermType; pattern: RegExp }> = [
  {
    type: 'amount',
    pattern: new RegExp(`(?:[₹$€£]\\s*${moneyNumber}|\\b(?:INR|USD|EUR|GBP)\\s*${moneyNumber}|\\b${moneyNumber}\\s*(?:INR|USD|EUR|GBP)\\b)(?!\\d|[,.]\\d)`, 'gi'),
  },
  {
    type: 'duration',
    pattern: /\b(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen|fifteen|twenty(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|thirty|forty[- ]five|sixty|ninety)\s*[-–]?\s+(?:(?:business|calendar|working)\s+)?(?:hours?|days?|weeks?|months?|years?)\b|\b\d+(?:\.\d+)?[-–](?:hours?|days?|weeks?|months?|years?)\b|\bnet\s*[-–]?\s*\d+\b/gi,
  },
  { type: 'percentage', pattern: /\b\d+(?:\.\d+)?\s*(?:%|\bpercent\b)/gi },
  {
    type: 'governing-law',
    pattern: new RegExp(`\\b(?:laws of|governing law\\s*:)\\s*(?<value>${location})`, 'giu'),
  },
  {
    type: 'jurisdiction',
    pattern: new RegExp(`\\b(?:courts?\\s+(?:of|in|at)\\s+(?!competent\\b)|(?:exclusive\\s+)?(?:jurisdiction|venue)\\s*:\\s*|exclusive\\s+(?:jurisdiction|venue)\\s+(?:of|in)\\s+(?!(?:the\\s+)?courts?\\b))(?<value>${location})`, 'giu'),
  },
]

export function extractKeyTerms(text: string): ExtractedTerm[] {
  return termPatterns
    .flatMap(({ type, pattern }) =>
      [...text.matchAll(pattern)].map((match) => ({
        type,
        text: match[0],
        value: (match.groups?.value ?? match[0]).replace(/\s+/g, ' '),
        startOffset: match.index,
        endOffset: match.index + match[0].length,
      })),
    )
    .sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset)
}

function isNegated(text: string, offset: number): boolean {
  const preceding = text.slice(Math.max(0, offset - 64), offset)
  return /(?:\b(?:no|not|never|without)\s+(?:(?:be|have|require|include|impose|allow|any|a|an|the|subject to)\s+){0,4}|\bnon[-‑–])$/i.test(preceding)
}

function gradeRisk(score: number): AnalysisReport['grade'] {
  if (score < 12) return 'A'
  if (score < 28) return 'B'
  if (score < 46) return 'C'
  if (score < 64) return 'D'
  if (score < 82) return 'E'
  return 'F'
}

export function analyzeDocument(text: string, options: AnalysisOptions = {}): AnalysisReport {
  const clauses = segmentClauses(text)
  const findings: Finding[] = []
  const severityCounts: AnalysisReport['severityCounts'] = { low: 0, medium: 0, high: 0, critical: 0 }
  const occurrences = new Map<string, number>()
  let weight = 0

  for (const clause of clauses) {
    for (const { id: ruleId, title, severity, category, summary, whyItMatters, suggestedRedline, negotiationTip, patterns } of rules) {
      let match: RegExpMatchArray | undefined
      for (const pattern of patterns) {
        for (const candidate of clause.text.matchAll(new RegExp(pattern, pattern.flags + 'g'))) {
          if (isNegated(clause.text, candidate.index)) continue
          if (!match || candidate.index < match.index! || (candidate.index === match.index && candidate[0].length > match[0].length)) {
            match = candidate
          }
          break
        }
      }
      if (match?.index === undefined) continue

      const startOffset = clause.startOffset + match.index
      findings.push({
        id: `${clause.id}:${ruleId}`,
        ruleId,
        clauseId: clause.id,
        title,
        category,
        severity,
        matchedText: match[0],
        summary,
        whyItMatters,
        suggestedRedline,
        negotiationTip,
        startOffset,
        endOffset: startOffset + match[0].length,
      })
      severityCounts[severity]++
      const previous = occurrences.get(ruleId) ?? 0
      weight += severityWeight[severity] / (previous + 1) ** 2
      occurrences.set(ruleId, previous + 1)
    }
  }

  const riskScore = Math.round(100 * (1 - Math.exp(-weight / 48)))
  return {
    title: options.title?.trim() || 'Untitled agreement',
    source: options.source,
    text,
    clauses,
    findings: findings.sort((a, b) => a.startOffset - b.startOffset || a.endOffset - b.endOffset),
    keyTerms: extractKeyTerms(text),
    riskScore,
    grade: gradeRisk(riskScore),
    severityCounts,
  }
}
