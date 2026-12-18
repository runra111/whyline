// Builds the WhyReport object described in docs/API.md, and its plain-text form for agents.
export function emptyReport(query) {
  return { query, issues: [], pages: [], decisions: [], warnings: [], replacements: [] };
}

export function sortDecisions(decisions) {
  // Decisions still in force first; replaced and cancelled ones after them.
  return [...decisions].sort(
    (a, b) => Number(Boolean(a.status)) - Number(Boolean(b.status)) || (b.date || '').localeCompare(a.date || '') || (b.confidence || 0) - (a.confidence || 0)
  );
}

// Agents read text better than nested JSON: one decision per block, sources last.
export function reportToText(report) {
  const lines = [];
  if (!report.decisions.length) {
    lines.push('No recorded decision was found for this.');
  }
  for (const d of sortDecisions(report.decisions)) {
    const replaced = d.status ? `(${d.status} by ${d.replacedBy.label}, no longer in force) ` : '';
    lines.push(`- ${replaced}${d.confidence < 0.5 ? '(possible, not confirmed) ' : ''}${d.text}`);
    if (d.context) lines.push(`  written right after it: ${d.context}`);
    lines.push(`  source: ${d.sourceTitle} (${d.sourceUrl})${d.author ? `, by ${d.author}` : ''}${d.date ? `, ${d.date.slice(0, 10)}` : ''}`);
  }
  if (report.issues.length) {
    lines.push('', 'Issues:');
    for (const i of report.issues) lines.push(`- ${i.key} ${i.summary} [${i.status}] ${i.url}`);
  }
  if (report.pages.length) {
    lines.push('', 'Confluence pages:');
    for (const p of report.pages) lines.push(`- ${p.title} ${p.url}`);
  }
  for (const w of report.warnings) lines.push('', `Warning: ${w}`);
  return lines.join('\n');
}
