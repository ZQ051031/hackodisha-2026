export type Severity = 'low' | 'medium' | 'high' | 'critical'

export type RiskCategory =
  | 'Intellectual property'
  | 'Work restrictions'
  | 'Renewal and exit'
  | 'Money and payments'
  | 'Liability'
  | 'Dispute resolution'
  | 'Work conditions'
  | 'Privacy and confidentiality'

export interface TextRange {
  startOffset: number
  endOffset: number
}

export interface Clause extends TextRange {
  id: string
  text: string
}

export interface Finding extends TextRange {
  id: string
  ruleId: string
  clauseId: string
  title: string
  category: RiskCategory
  severity: Severity
  matchedText: string
  summary: string
  whyItMatters: string
  suggestedRedline: string
  negotiationTip: string
}

export type TermType = 'amount' | 'duration' | 'percentage' | 'governing-law' | 'jurisdiction'

export interface ExtractedTerm extends TextRange {
  type: TermType
  text: string
  value: string
}

export interface AnalysisOptions {
  title?: string
  source?: string
}

export interface AnalysisReport {
  title: string
  source?: string
  text: string
  clauses: Clause[]
  findings: Finding[]
  keyTerms: ExtractedTerm[]
  riskScore: number
  grade: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
  severityCounts: Record<Severity, number>
}

export interface DiffSegment {
  type: 'equal' | 'added' | 'removed'
  lines: string[]
}

export interface ComparisonReport {
  baseReport: AnalysisReport
  revisedReport: AnalysisReport
  segments: DiffSegment[]
  riskScoreDelta: number
  resolvedFindings: Finding[]
  introducedFindings: Finding[]
  persistingFindings: Finding[]
}
