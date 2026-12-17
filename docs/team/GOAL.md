# Цель: мини dev-team (AntsFarm)

## Задача
Выполнить 2 реальные задачи проекта параллельно с помощью оркестратора и 2 агентов-специалистов, с изолированными git worktrees, handoff-артефактами, QA/review и одним фоновым cron-workflow.

## Роли
- **Оркестратор (основная сессия):** декомпозиция цели, создание worktrees/веток, постановка задач, контроль handoff, QA/review, интеграция.
- **Агент A (Feature/API):** реализует задачу A в своём worktree.
- **Агент B (QA/CI):** реализует задачу B в своём worktree и готовит handoff.

## Задачи
### Задача A — API-эндпоинт для данных колонии
- Ветка/worktree: `feat/task-a-ants-api` / `../AntsFarm-wt-task-a`
- Объём:
  - Добавить `GET /api/ants` с возвратом данных колонии и статистики (JSON).
  - Добавить тесты (happy path + error path при ошибке чтения данных).
  - Не раскрывать секреты/stack trace в ошибках.
- Критерии приёмки:
  - `npm run lint`, `npm test`, `npm run build` проходят.
  - Эндпоинт возвращает `200` и поля `queen/workers/soldiers/stats`.

### Задача B — Фоновый health-monitor workflow (cron)
- Ветка/worktree: `chore/task-b-health-monitor` / `../AntsFarm-wt-task-b`
- Объём:
  - Добавить `.github/workflows/health-monitor.yml`.
  - Триггеры: `schedule` (каждые 30 минут) + `workflow_dispatch`.
  - Проверять `https://ants-farm.vercel.app/api/health` и `/api/health/ready` (ожидать 200 и корректный статус).
  - Падать при неуспешной проверке.
- Критерии приёмки:
  - YAML валиден.
  - URL задан явно, шаги проверки понятны.

## QA-гейт (для каждой задачи)
- [ ] Соответствие объёму задачи
- [ ] Lint/tests/build проходят (где применимо)
- [ ] Нет секретов / небезопасной утечки ошибок
- [ ] Handoff заполнен
- [ ] Review заполнен (`APPROVE` или `BLOCK`)

## Замер
Зафиксировать в `docs/team/METRICS.md`: wall-clock время, количество сессий/агентов, токены (если доступны), переделки/конфликты, сравнение «1 агент vs команда».
