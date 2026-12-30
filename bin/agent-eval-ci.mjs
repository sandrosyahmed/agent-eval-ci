#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { compareRuns, evaluateSuite } from "../src/evaluator.mjs";
import { formatDiffMarkdown, formatEvalTerminal } from "../src/reporter.mjs";

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(`agent-eval-ci — Prompt & tool-call regression testing harness

Usage:
  agent-eval-ci eval <suite.json> <traces.json>
  agent-eval-ci diff <suite.json> <baseline.json> <candidate.json> [--format markdown|json] [--fail-on-regression]
`);
  process.exit(0);
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), "utf8"));
}

if (cmd === "eval") {
  const [, suitePath, tracesPath] = args;
  const result = evaluateSuite(readJson(suitePath), readJson(tracesPath));
  console.log(formatEvalTerminal(result));
  process.exit(result.failedCount > 0 ? 1 : 0);
}

if (cmd === "diff") {
  const [, suitePath, basePath, candPath] = args;
  const formatIdx = args.indexOf("--format");
  const format = formatIdx !== -1 ? args[formatIdx + 1] : "markdown";
  const failOnRegression = args.includes("--fail-on-regression");

  const suite = readJson(suitePath);
  const baseEval = evaluateSuite(suite, readJson(basePath));
  const candEval = evaluateSuite(suite, readJson(candPath));
  const diff = compareRuns(baseEval, candEval);

  if (format === "json") {
    console.log(JSON.stringify(diff, null, 2));
  } else {
    console.log(formatDiffMarkdown(diff));
  }

  process.exit(failOnRegression && diff.hasRegression ? 1 : 0);
}

console.error(`Unknown command: ${cmd}`);
process.exit(1);
