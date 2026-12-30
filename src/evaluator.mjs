export function evaluateCase(spec, trace) {
  const failures = [];
  if (!trace) {
    return {
      id: spec.id,
      name: spec.name,
      passed: false,
      latencyMs: 0,
      costUsd: 0,
      failures: ["Missing trace for test case"],
    };
  }

  const calledTools = new Set(
    Array.isArray(trace.toolCalls)
      ? trace.toolCalls.map((t) => (typeof t === "string" ? t : t.name))
      : [],
  );

  for (const requiredTool of spec.expectedTools ?? []) {
    if (!calledTools.has(requiredTool)) {
      failures.push(`Expected tool "${requiredTool}" was not called`);
    }
  }

  for (const bannedTool of spec.forbiddenTools ?? []) {
    if (calledTools.has(bannedTool)) {
      failures.push(`Forbidden tool "${bannedTool}" was invoked`);
    }
  }

  const outputText =
    typeof trace.output === "string"
      ? trace.output
      : JSON.stringify(trace.output ?? "");

  for (const phrase of spec.outputContains ?? []) {
    if (!outputText.toLowerCase().includes(phrase.toLowerCase())) {
      failures.push(`Output missing expected phrase "${phrase}"`);
    }
  }

  if (Array.isArray(spec.requiredJsonKeys) && spec.requiredJsonKeys.length > 0) {
    let parsed = null;
    if (trace.output && typeof trace.output === "object") {
      parsed = trace.output;
    } else {
      try {
        parsed = JSON.parse(outputText);
      } catch {
        failures.push("Output is not valid JSON");
      }
    }
    if (parsed && typeof parsed === "object") {
      for (const key of spec.requiredJsonKeys) {
        if (!(key in parsed)) {
          failures.push(`JSON output missing required key "${key}"`);
        }
      }
    }
  }

  const latencyMs = Number(trace.latencyMs ?? 0);
  if (spec.maxLatencyMs !== undefined && latencyMs > spec.maxLatencyMs) {
    failures.push(`Latency ${latencyMs}ms exceeded budget ${spec.maxLatencyMs}ms`);
  }

  const costUsd = Number(trace.costUsd ?? 0);
  if (spec.maxCostUsd !== undefined && costUsd > spec.maxCostUsd) {
    failures.push(`Cost $${costUsd.toFixed(4)} exceeded budget $${spec.maxCostUsd.toFixed(4)}`);
  }

  return {
    id: spec.id,
    name: spec.name,
    passed: failures.length === 0,
    latencyMs,
    costUsd,
    failures,
  };
}

export function evaluateSuite(suite, traces) {
  const traceById = new Map(traces.map((t) => [t.caseId ?? t.id, t]));
  const results = suite.cases.map((spec) =>
    evaluateCase(spec, traceById.get(spec.id)),
  );

  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = results.length;
  const passRate = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
  const avgLatencyMs =
    totalCount > 0
      ? Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / totalCount)
      : 0;
  const totalCostUsd = Number(
    results.reduce((s, r) => s + r.costUsd, 0).toFixed(6),
  );

  return {
    suiteName: suite.name || "Agent Eval Suite",
    totalCount,
    passedCount,
    failedCount: totalCount - passedCount,
    passRate,
    avgLatencyMs,
    totalCostUsd,
    results,
  };
}

export function compareRuns(baselineEval, candidateEval) {
  const baseMap = new Map(baselineEval.results.map((r) => [r.id, r]));
  const regressions = [];
  const improvements = [];

  for (const cand of candidateEval.results) {
    const base = baseMap.get(cand.id);
    if (base?.passed && !cand.passed) {
      regressions.push({
        id: cand.id,
        name: cand.name,
        failures: cand.failures,
      });
    } else if (base && !base.passed && cand.passed) {
      improvements.push({ id: cand.id, name: cand.name });
    }
  }

  const passRateDelta = candidateEval.passRate - baselineEval.passRate;
  const latencyDeltaPct =
    baselineEval.avgLatencyMs > 0
      ? Math.round(
          ((candidateEval.avgLatencyMs - baselineEval.avgLatencyMs) /
            baselineEval.avgLatencyMs) *
            100,
        )
      : 0;
  const costDeltaPct =
    baselineEval.totalCostUsd > 0
      ? Math.round(
          ((candidateEval.totalCostUsd - baselineEval.totalCostUsd) /
            baselineEval.totalCostUsd) *
            100,
        )
      : 0;

  return {
    suiteName: candidateEval.suiteName,
    hasRegression: regressions.length > 0 || passRateDelta < 0,
    passRateDelta,
    latencyDeltaPct,
    costDeltaPct,
    baseline: baselineEval,
    candidate: candidateEval,
    regressions,
    improvements,
  };
}
