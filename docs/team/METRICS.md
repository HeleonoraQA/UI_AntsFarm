# Metrics: 1 agent vs team

## Run
- Date: 2026-12-17
- Project: UI_AntsFarm
- Tasks: Task A (API `/api/ants`) + Task B (`health-monitor` cron workflow)

## Measurements

| Metric | 1 agent (sequential, estimated/baseline) | Team (orchestrator + 2 specialists) |
|---|---:|---:|
| Wall-clock time | TBD | TBD |
| Active execution time (sum) | TBD | TBD |
| Token/usage (session totals) | TBD | TBD |
| Manual interventions | TBD | TBD |
| Rework/review fixes | TBD | TBD |
| Merge conflicts | TBD | TBD |

## Notes
- Baseline "1 agent" is estimated from sequential execution of equivalent scope (single session, no parallel worktrees).
- Team run uses isolated git worktrees and handoff artifacts.

## Evidence
- Git timestamps:
- Session/usage evidence:
- CI runs:
