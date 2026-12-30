# agent-eval-ci

**Zero-Dependency Prompt & Tool-Call Regression Testing Harness for AI Agents in CI/CD.**

**Live Eval Diff Viewer:** [sandrosyahmed.github.io/agent-eval-ci](https://sandrosyahmed.github.io/agent-eval-ci/)

## Why This Matters in 2027

Changing one line in a system prompt or swapping models silently breaks tool-calling accuracy, JSON schemas, latency budgets, or token costs in production AI agents. `agent-eval-ci` runs deterministic assertions over agent execution traces, diffs candidate runs against a baseline, outputs a **GitHub PR Comment Markdown Diff Table**, and fails CI on regressions.

## Assertions Supported

- `expectedTools`: Verify required tools were called
- `forbiddenTools`: Block unsafe or unwanted tool calls
- `requiredJsonKeys`: Validate structured JSON output keys
- `outputContains`: Verify required phrases or facts appear in the response
- `maxLatencyMs` & `maxCostUsd`: Enforce production SLA & FinOps budgets

## Quick Start

```bash
# Evaluate a baseline trace run
npm run demo:eval

# Diff candidate vs baseline and generate a GitHub PR Markdown table
npm run demo:diff

# Run unit tests
npm test
```

## License

MIT
