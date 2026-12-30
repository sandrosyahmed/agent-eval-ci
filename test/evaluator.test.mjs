import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { compareRuns, evaluateSuite } from "../src/evaluator.mjs";
import { formatDiffMarkdown } from "../src/reporter.mjs";

const suite = JSON.parse(fs.readFileSync(path.resolve("examples/suite.json"), "utf8"));
const baseTraces = JSON.parse(
  fs.readFileSync(path.resolve("examples/baseline-traces.json"), "utf8"),
);
const candTraces = JSON.parse(
  fs.readFileSync(path.resolve("examples/candidate-traces.json"), "utf8"),
);

test("baseline traces pass 100% of assertions", () => {
  const res = evaluateSuite(suite, baseTraces);
  assert.equal(res.passRate, 100);
  assert.equal(res.failedCount, 0);
});

test("compareRuns catches missing expected tool regression and formats PR markdown", () => {
  const baseEval = evaluateSuite(suite, baseTraces);
  const candEval = evaluateSuite(suite, candTraces);
  const diff = compareRuns(baseEval, candEval);

  assert.equal(diff.hasRegression, true);
  assert.equal(diff.regressions.length, 1);
  assert.equal(diff.regressions[0].id, "refund-lookup");

  const md = formatDiffMarkdown(diff);
  assert.ok(md.includes("REGRESSION DETECTED"));
  assert.ok(md.includes("check_refund_policy"));
});
