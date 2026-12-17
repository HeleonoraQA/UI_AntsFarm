# Handoff – Task B (Scheduled health monitor workflow)

## Goal
- Add a scheduled GitHub Actions workflow that monitors the production health endpoints for `https://ants-farm.vercel.app` and fails when either endpoint is unhealthy.

## Scope (what this task owns)
- `.github/workflows/health-monitor.yml` (new workflow)
- `docs/team/HANDOFF-task-b.md` (this handoff)

## Changes
- Files changed:
  - `.github/workflows/health-monitor.yml` (new)
  - `docs/team/HANDOFF-task-b.md` (new)
- Summary:
  - Added `Health Monitor` workflow with triggers `schedule` (`*/30 * * * *`, every 30 minutes) and `workflow_dispatch`.
  - Configured job `health-check` on `ubuntu-latest` with explicit `BASE_URL: https://ants-farm.vercel.app` env and minimal `permissions: contents: read`.
  - Step 1 checks `GET $BASE_URL/api/health`: fails on non-200 HTTP status or if JSON `.status` is not `"ok"`.
  - Step 2 checks `GET $BASE_URL/api/health/ready`: fails on non-200 HTTP status or if JSON `.status` is not `"ready"`.
  - Uses `curl -sS -o <body_file> -w "%{http_code}"` to capture status + body, prints response for diagnostics, and emits clear `ERROR:` messages on failure.

## How to verify
Commands run:
```bash
# YAML well-formedness check (Node v22.15.0 available; PyYAML not installed in Python env)
npx -y js-yaml .github/workflows/health-monitor.yml > $null 2>&1; echo "EXIT:$LASTEXITCODE"
# Result: EXIT:0

# Sanity diff / status
git status
git diff --stat
```
Results:
- YAML parse: PASS (`js-yaml` exited 0).
- `git status`: shows new untracked files `.github/workflows/health-monitor.yml` and `docs/team/HANDOFF-task-b.md` (before commit).
- `git diff --stat`: empty before staging (new untracked files only); changes confirmed via `git status`.

## Evidence
- Workflow file: `.github/workflows/health-monitor.yml`
- YAML validation: `npx -y js-yaml .github/workflows/health-monitor.yml` exit code `0` (PowerShell, Node v22.15.0).
- Manual review confirms required triggers, job name, env URL, curl-based checks, JSON assertions, and `permissions: contents: read`.

## Risks / Follow-ups
- The workflow checks the live production URL (`https://ants-farm.vercel.app`); failures may reflect production outages or deploys in progress (noise possible, but intended).
- `jq` is used for JSON assertions (preinstalled on `ubuntu-latest` GitHub runners). If runner image changes, this assumption should be revisited.
- No notification channel (Slack/email) is configured; failures will surface only in GitHub Actions. Add alerting if desired.
- `workflow_dispatch` allows manual runs but no inputs; URL is fixed via env (explicit as required).

## Status
- [x] Ready for QA review
- [ ] Ready to merge

## Next owner
- Orchestrator / QA agent: review workflow meets Task B acceptance criteria, then merge/integrate with Task A branch as planned.
