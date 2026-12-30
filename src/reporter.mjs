function fmtDelta(n, suffix = "") {
  if (n > 0) return `+${n}${suffix}`;
  return `${n}${suffix}`;
}

export function formatEvalTerminal(evalResult) {
  const lines = [
    `\nagent-eval-ci — ${evalResult.suiteName}`,
    "==============================================",
    `Pass Rate   : ${evalResult.passedCount}/${evalResult.totalCount} (${evalResult.passRate}%)`,
    `Avg Latency : ${evalResult.avgLatencyMs}ms`,
    `Total Cost  : $${evalResult.totalCostUsd.toFixed(4)}`,
    "",
  ];
  for (const r of evalResult.results) {
    lines.push(`  ${r.passed ? "PASS" : "FAIL"} [${r.id}] ${r.name} (${r.latencyMs}ms, $${r.costUsd.toFixed(4)})`);
    for (const f of r.failures) lines.push(`       - ${f}`);
  }
  lines.push("");
  return lines.join("\n");
}

export function formatDiffMarkdown(diff) {
  const status = diff.hasRegression ? "REGRESSION DETECTED" : "PASS (No Regressions)";
  const lines = [
    `## agent-eval-ci Report — ${diff.suiteName}`,
    "",
    `**Status:** ${status}`,
    "",
    "| Metric | Baseline | Candidate | Delta |",
    "| :--- | :--- | :--- | :--- |",
    `| **Pass Rate** | ${diff.baseline.passRate}% (${diff.baseline.passedCount}/${diff.baseline.totalCount}) | ${diff.candidate.passRate}% (${diff.candidate.passedCount}/${diff.candidate.totalCount}) | **${fmtDelta(diff.passRateDelta, "%")}** |`,
    `| **Avg Latency** | ${diff.baseline.avgLatencyMs}ms | ${diff.candidate.avgLatencyMs}ms | ${fmtDelta(diff.latencyDeltaPct, "%")} |`,
    `| **Total Cost** | $${diff.baseline.totalCostUsd.toFixed(4)} | $${diff.candidate.totalCostUsd.toFixed(4)} | ${fmtDelta(diff.costDeltaPct, "%")} |`,
    "",
  ];

  if (diff.regressions.length > 0) {
    lines.push("### Regressions");
    for (const reg of diff.regressions) {
      lines.push(`- **\`${reg.id}\` (${reg.name})**: ${reg.failures.join("; ")}`);
    }
    lines.push("");
  }

  if (diff.improvements.length > 0) {
    lines.push("### Improvements");
    for (const imp of diff.improvements) {
      lines.push(`- **\`${imp.id}\` (${imp.name})**: Now passing`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
