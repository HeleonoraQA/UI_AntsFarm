# Metrics: 1 agent vs team

## Run
- Date: 2026-12-17
- Project: UI_AntsFarm
- Tasks:
  - Task A — `GET /api/ants` endpoint + tests (`feat/task-a-ants-api`)
  - Task B — `.github/workflows/health-monitor.yml` cron/dispatch workflow (`chore/task-b-health-monitor`)

## Measurements

| Metric | 1 agent (sequential, baseline estimate) | Team (orchestrator + 2 specialists) |
|---|---:|---:|
| Wall-clock time (setup → integration merged) | ~7-9 min (est.) | **~4 min 11 sec** (`11:32:48` → `11:36:59` +03:00) |
| Task execution window | ~5 min 20 sec (sum, sequential) | **~2 min 51 sec** parallel window (`~11:33:05` launch → `11:35:54` last task commit) |
| Active execution time (sum) | ~5 min 20 sec (est.) | ~5 min 21 sec (Task A ~2m49s + Task B ~1m58s) + orchestrator QA/integration ~1m |
| Token/usage (session totals) | 1 session (all work) — token counter not exposed in harness | 3 sessions total (1 orchestrator + 2 background `general` subagents) — per-session token counters not exposed in harness |
| Manual interventions | 1 (same operator) | 1 (orchestrator), agents autonomous after prompts |
| Rework/review fixes | 0 (est.) | 0 (both tasks approved on first QA pass) |
| Merge conflicts | 0 | 0 (isolated worktrees, non-overlapping files) |
| QA checks after integration | lint/test/build | lint/test/build (PASS) |

## Notes
- "1 agent" baseline is an estimate for the same scope done sequentially by one session (no parallelism). Wall-clock is higher because Task A and Task B cannot overlap.
- Team run used isolated git worktrees and role-specific handoff artifacts; QA/review was performed by orchestrator before integration.
- Token usage was **not exposed** by the runtime for this session/subagent breakdown; proxy metric recorded = number of agent sessions and wall-clock.

## Evidence
- Git timestamps:
  - `08f392b 2026-12-17 11:32:48 +0300 chore: add team orchestration templates`
  - `86c33c2 2026-12-17 11:35:03 +0300 chore: add scheduled health monitor workflow` (Task B)
  - `c7ea119 2026-12-17 11:35:54 +0300 feat(api): add GET /api/ants endpoint with tests` (Task A)
  - `b493314 2026-12-17 11:36:48 +0300 docs: add QA reviews for parallel tasks`
  - `56a0bd1 2026-12-17 11:36:54 +0300 merge: integrate Task A ants API`
  - `f73c583 2026-12-17 11:36:59 +0300 merge: integrate Task B health monitor workflow`
- Worktrees:
  - `C:\Users\Admin\Documents\AntsFarm-wt-task-a` (`feat/task-a-ants-api`)
  - `C:\Users\Admin\Documents\AntsFarm-wt-task-b` (`chore/task-b-health-monitor`)
- QA: `docs/team/REVIEW-task-a.md` (APPROVE), `docs/team/REVIEW-task-b.md` (APPROVE)
- Post-integration checks: `npm run lint` PASS, `npm test` PASS (4 files / 17 tests), `npm run build` PASS (`/api/ants` present)
- Background workflow: `.github/workflows/health-monitor.yml` (`*/30 * * * *` + `workflow_dispatch`)
