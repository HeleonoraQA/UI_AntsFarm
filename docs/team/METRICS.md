# Метрики: 1 агент vs команда

## Прогон
- Дата: 2026-12-17
- Проект: UI_AntsFarm
- Базовый коммит (одинаковый): `08f392b` (`chore: add team orchestration templates`)
- Критерии приёмки (одинаковые для обоих прогонов):
  - Task A: `GET /api/ants` возвращает `{ queen, workers, soldiers, stats, updatedAt }`, Cache-Control no-store, безопасный 500; тесты happy+error path; `npm run lint/test/build` PASS.
  - Task B: `.github/workflows/health-monitor.yml` с `schedule */30 * * * *` + `workflow_dispatch`, проверки `/api/health` и `/api/health/ready` на 200 и ожидаемый статус; YAML валиден.

## Фактические замеры

### Командный прогон (оркестратор + 2 агента, параллельно)
Источник: `scripts/session-metrics.py` (выгрузка из `~/.local/share/opencode/opencode.db`).

| Сессия | Роль | Ассистентские сообщения | Input | Output | Reasoning | Cache read | Cache write | Total tokens | Wall clock |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `ses_dafd25f13ffedHBNKkn2a02Q4d` (окно 11:30:00–11:45:00 +03:00) | Оркестратор | 44 | 128 557 | 10 838 | 3 744 | 4 252 672 | 0 | 4 395 811 | 778.5 c |
| `ses_d7cdd8705ffeEaRV26xgnZUHva` | Agent A (Task A) | 22 | 47 304 | 3 707 | 1 748 | 298 496 | 0 | 351 255 | 163.4 c |
| `ses_d7cdd8702ffeb5inEXHRHUMbI7` | Agent B (Task B) | 17 | 48 806 | 2 528 | 2 330 | 180 224 | 0 | 233 888 | 112.7 c |
| **Итого команда** | **3 сессии** | **83** | **224 667** | **17 073** | **7 822** | **4 731 392** | **0** | **4 980 954** | **wall-clock ~4м 11с** (git: 11:32:48→11:36:59 +03:00) |

### Одиночный агент (последовательно, тот же объём)
Источник: `scripts/session-metrics.py`.

| Сессия | Роль | Ассистентские сообщения | Input | Output | Reasoning | Cache read | Cache write | Total tokens | Wall clock |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `ses_d7ac93766ffep64AndV2cTBzxa` | 1 агент (Task A + Task B последовательно) | 43 | 61 327 | 5 622 | 4 026 | 1 037 056 | 0 | 1 108 031 | 248.0 c (4м 8с) |

## Сравнение (фактическое)

| Метрика | 1 агент (последовательно) | Команда (оркестратор + 2 агента) |
|---|---:|---:|
| Wall-clock полного прогона | **248 с (4м 08с)** по сессии; коммиты 06b6f8b→894cc64 | **~251 с (4м 11с)** по git timestamps (11:32:48→11:36:59); задачи параллельно |
| Окно выполнения задач | последовательно внутри одной сессии | Task A 163.4с + Task B 112.7с параллельно (перекрытие) |
| Сессий | 1 | 3 (оркестратор + 2 специалиста) |
| Ассистентские сообщения | 43 | 83 |
| Input tokens | 61 327 | 224 667 |
| Output tokens | 5 622 | 17 073 |
| Reasoning tokens | 4 026 | 7 822 |
| Cache read tokens | 1 037 056 | 4 731 392 |
| **Total tokens (вкл. cache read)** | **1 108 031** | **4 980 954** |
| Стоимость (по данным DB) | $0.0000 | $0.0000 |
| Конфликты merge | 0 | 0 |
| Переделки после QA | 0 | 0 |
| Проверки | lint/test/build PASS | lint/test/build PASS |

## Вывод
- По фактическому wall-clock на этом объёме (2 небольшие независимые задачи) **параллельная команда не дала заметного выигрыша**: 4м 11с (команда) vs 4м 08с (1 агент). Причина — накладные расходы оркестрации (создание worktrees, промпты, QA/review, интеграция) съели выигрыш от параллельного выполнения.
- По фактическому расходу токенов команда дороже: **4 980 954** total tokens (из них 4.73M cache read) vs **1 108 031** у одного агента; также выше output/reasoning (17 073 / 7 822 vs 5 622 / 4 026), т.к. работает 3 сессии.
- Параллелизм остаётся полезным, когда задачи крупнее/дольше и orchestration overhead меньше доли полезной работы; для маленьких задач один агент оказался эффективнее по токенам и сопоставим по времени.

## Ограничения замера
- `Total tokens` включает `cache read` (доминирует в обоих прогонах), поэтому не равен «оплачиваемым новым токенам» 1:1; для сравнения приведены также input/output/reasoning отдельно.
- Окно оркестратора для командного прогона взято как 11:30:00–11:45:00 +03:00 (покрывает setup/dispatch/QA/integration этого прогона).
- Стоимость в DB = $0.0 (модель в локальном прайс-листе не сопоставлена); сравнение выполнено по токенам и времени.

## Доказательства
- Скрипт выгрузки: [`scripts/session-metrics.py`](../../scripts/session-metrics.py)
- Сырые выгрузки: [`docs/team/metrics-team-run.txt`](./metrics-team-run.txt), [`docs/team/metrics-baseline-single.txt`](./metrics-baseline-single.txt)
- Командный прогон (git): `08f392b` (setup), `c7ea119` (Task A), `86c33c2` (Task B), `56a0bd1`/`f73c583` (merge), `43239ad` (metrics)
- Baseline single-agent (worktree `../AntsFarm-wt-baseline-single`, branch `chore/baseline-single-agent`): `06b6f8b` (Task A), `fe29aaa` (Task B), `894cc64` (handoff)
- QA: `docs/team/REVIEW-task-a.md`, `docs/team/REVIEW-task-b.md`