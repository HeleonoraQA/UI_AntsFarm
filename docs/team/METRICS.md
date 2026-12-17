# Метрики: 1 агент vs команда

## Прогон
- Дата: 2026-12-17
- Проект: UI_AntsFarm
- Задачи:
  - Задача A — `GET /api/ants` endpoint + тесты (`feat/task-a-ants-api`)
  - Задача B — cron workflow `health-monitor` (`chore/task-b-health-monitor`)

## Замеры

| Метрика | 1 агент (последовательно, оценка) | Команда (оркестратор + 2 специалиста) |
|---|---:|---:|
| Wall-clock (настройка → интеграция в main) | ~7–9 мин (оценка) | **~4 мин 11 сек** (`11:32:48` → `11:36:59 +03:00`) |
| Окно выполнения задач | ~5 мин 20 сек (сумма, последовательно) | **~2 мин 51 сек** параллельно (`~11:33:05` запуск → `11:35:54` последний коммит задачи) |
| Активное время (сумма) | ~5 мин 20 сек (оценка) | ~5 мин 21 сек (A ~2м49с + B ~1м58с) + QA/интеграция оркестратора ~1м |
| Токены/usage (по сессиям) | 1 сессия — счётчик токенов в harness не экспонируется | 3 сессии (1 оркестратор + 2 фоновых `general` subagent) — per-session счётчик токенов в harness не экспонируется |
| Ручные вмешательства | 1 (тот же оператор) | 1 (оркестратор); агенты работали автономно после промпта |
| Переделки/правки после review | 0 (оценка) | 0 (обе задачи APPROVE с первого прохода QA) |
| Конфликты merge | 0 | 0 (изолированные worktrees, непересекающиеся файлы) |
| QA-проверки после интеграции | lint/test/build | lint/test/build (PASS) |

## Примечания
- База «1 агент» — оценка для того же объёма работ, выполненного последовательно одной сессией (без параллелизма).
- Командный прогон использовал изолированные git worktrees и handoff-артефакты; QA/review выполнен оркестратором до интеграции.
- Точные токены по сессиям runtime не показал; зафиксирован proxy-показатель — количество сессий/агентов и wall-clock время.

## Доказательства
- Git timestamps:
  - `08f392b 2026-12-17 11:32:48 +0300 chore: add team orchestration templates`
  - `86c33c2 2026-12-17 11:35:03 +0300 chore: add scheduled health monitor workflow` (Задача B)
  - `c7ea119 2026-12-17 11:35:54 +0300 feat(api): add GET /api/ants endpoint with tests` (Задача A)
  - `b493314 2026-12-17 11:36:48 +0300 docs: add QA reviews for parallel tasks`
  - `56a0bd1 2026-12-17 11:36:54 +0300 merge: integrate Task A ants API`
  - `f73c583 2026-12-17 11:36:59 +0300 merge: integrate Task B health monitor workflow`
- Worktrees:
  - `C:\Users\Admin\Documents\AntsFarm-wt-task-a` (`feat/task-a-ants-api`)
  - `C:\Users\Admin\Documents\AntsFarm-wt-task-b` (`chore/task-b-health-monitor`)
- QA: `docs/team/REVIEW-task-a.md` (APPROVE), `docs/team/REVIEW-task-b.md` (APPROVE)
- Проверки после интеграции: `npm run lint` PASS, `npm test` PASS (4 файла / 17 тестов), `npm run build` PASS (`/api/ants` присутствует)
- Фоновый workflow: `.github/workflows/health-monitor.yml` (`*/30 * * * *` + `workflow_dispatch`)