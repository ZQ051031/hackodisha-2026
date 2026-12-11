import type { AnalysisReport, Finding } from './types'

const disclaimer = 'This automated review flags wording to investigate; it is not legal advice or a determination of enforceability.'

function findingExcerpt(report: AnalysisReport, finding: Finding): string {
  return report.clauses.find(({ id }) => id === finding.clauseId)?.text ?? finding.matchedText
}

export function generateNegotiationEmail(report: AnalysisReport, selectedFindingIds?: readonly string[]): string {
  const selection = selectedFindingIds === undefined ? undefined : new Set(selectedFindingIds)
  const findings = report.findings.filter(({ id }) => selection === undefined || selection.has(id))
  const title = report.title.replace(/\s+/g, ' ')
  if (!findings.length) {
    return [
      `Subject: Follow-up on ${title}`,
      'Hi,',
      'Thank you for sharing the draft. I’m reviewing the agreement and don’t have any specific revisions to propose in this message.',
      'Thanks,',
    ].join('\n\n')
  }

  const requests = findings.map((finding, index) => [
    `${index + 1}. ${finding.title}`,
    `   Current wording: “${finding.matchedText.replace(/\s+/g, ' ')}”`,
    `   Proposed revision: ${finding.suggestedRedline}`,
  ].join('\n'))
  return [
    `Subject: Proposed revisions to ${title}`,
    'Hi,',
    'Thank you for sharing the draft. Before signing, could we discuss the following changes?',
    ...requests,
    'I’m happy to discuss wording that addresses both sides’ concerns. Could you send an updated draft when we’ve agreed on the changes?',
    'Thanks,',
  ].join('\n\n')
}

function inlineMarkdown(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/[\\`*_{}\[\]<>()#+\-.!|~]/g, '\\$&')
}

export function exportReportMarkdown(report: AnalysisReport): string {
  const sections = [
    `# ClauseLens review: ${inlineMarkdown(report.title)}`,
    `**Risk score:** ${report.riskScore}/100 · **Grade:** ${report.grade}\n\n${disclaimer}`,
  ]
  if (report.source) sections.push(`**Source:** ${inlineMarkdown(report.source)}`)
  sections.push('## Findings')
  if (!report.findings.length) sections.push('No configured risk rules matched this text.')
  for (const finding of report.findings) {
    const quote = findingExcerpt(report, finding)
      .split(/\r\n|\r|\n/)
      .map((line) => `> ${inlineMarkdown(line)}`)
      .join('\n')
    sections.push([
      `### ${finding.title} (${finding.severity})`,
      finding.summary,
      quote,
      `**Why it matters:** ${finding.whyItMatters}`,
      `**Suggested wording:** ${finding.suggestedRedline}`,
      `**Negotiation tip:** ${finding.negotiationTip}`,
    ].join('\n\n'))
  }
  sections.push('## Key terms')
  sections.push(report.keyTerms.length
    ? report.keyTerms.map(({ type, value }) => `- **${type}:** ${inlineMarkdown(value)}`).join('\n')
    : 'No key terms extracted.')
  return `${sections.join('\n\n')}\n`
}

export function exportReportJson(report: AnalysisReport): string {
  return `${JSON.stringify(report, null, 2)}\n`
}
