# Goal: Mini dev-team (AntsFarm)

## Objective
Deliver 2 real project tasks in parallel using an orchestrator + 2 specialist agents, with isolated git worktrees, handoff artifacts, QA review, and one background cron workflow.

## Roles
- **Orchestrator (main session):** decomposes work, creates worktrees/branches, assigns tasks, reviews, integrates.
- **Agent A (Feature/API):** implements Task A in its own worktree.
- **Agent B (QA/CI):** implements Task B in its own worktree and performs QA review notes.

## Tasks
### Task A — API endpoint for colony data
- Branch/worktree: `feat/task-a-ants-api` / `../AntsFarm-wt-task-a`
- Scope:
  - Add `GET /api/ants` route returning colony data + stats (JSON).
  - Add `GET` behavior tests (happy path + error path when store read fails).
  - Keep response safe (no secrets/stack traces).
- Acceptance:
  - `npm run lint`, `npm test`, `npm run build` pass in worktree.
  - Endpoint returns `200` with `queen/workers/soldiers/stats`.

### Task B — Scheduled health monitor workflow (cron)
- Branch/worktree: `chore/task-b-health-monitor` / `../AntsFarm-wt-task-b`
- Scope:
  - Add `.github/workflows/health-monitor.yml`.
  - Triggers: `schedule` (every 30 minutes) + `workflow_dispatch`.
  - Checks `https://ants-farm.vercel.app/api/health` and `/api/health/ready` return 200.
  - Fails job on non-200 / unhealthy response.
- Acceptance:
  - Workflow YAML is valid.
  - Uses explicit URL env/var and clear step names.

## QA gate (for each task)
- [ ] Scope matches task
- [ ] Lint/tests/build pass (as applicable)
- [ ] No secrets / no unsafe error leakage
- [ ] Handoff artifact completed
- [ ] Review note completed (`APPROVE` or `BLOCK`)

## Measurement
Record in `docs/team/METRICS.md`: wall-clock time, agent count, token/usage notes, rework/conflicts, one-agent-vs-team comparison.
