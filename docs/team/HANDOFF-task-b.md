# Handoff — Задача B (плановый health-monitor workflow)

## Цель
- Добавить плановый GitHub Actions workflow, который мониторит production health endpoints для `https://ants-farm.vercel.app` и падает при неуспешной проверке.

## Объём (что входит в задачу)
- `.github/workflows/health-monitor.yml` (новый workflow)
- `docs/team/HANDOFF-task-b.md` (этот handoff)

## Изменения
- Изменённые файлы:
  - `.github/workflows/health-monitor.yml` (новый)
  - `docs/team/HANDOFF-task-b.md` (новый)
- Кратко:
  - Добавлен workflow `Health Monitor` с триггерами `schedule` (`*/30 * * * *`, каждые 30 минут) и `workflow_dispatch`.
  - Job `health-check` на `ubuntu-latest`, явный `BASE_URL: https://ants-farm.vercel.app`, минимальные `permissions: contents: read`.
  - Шаг 1: `GET $BASE_URL/api/health` — падение при не-200 или если JSON `.status != "ok"`.
  - Шаг 2: `GET $BASE_URL/api/health/ready` — падение при не-200 или если JSON `.status != "ready"`.
  - Используется `curl -sS -o <body_file> -w "%{http_code}"`, вывод тела ответа и понятные сообщения `ERROR:`.

## Как проверить
Команды:
```bash
# Проверка валидности YAML (Node v22.15.0; PyYAML в Python окружении отсутствует)
npx -y js-yaml .github/workflows/health-monitor.yml > $null 2>&1; echo "EXIT:$LASTEXITCODE"
# Результат: EXIT:0

# Проверка изменений
git status
git diff --stat
```
Результат:
- Проверка YAML: PASS (`js-yaml` exit code 0).
- Изменения ограничены workflow + handoff.

## Доказательства
- Файл workflow: `.github/workflows/health-monitor.yml`
- Валидация YAML: `npx -y js-yaml .github/workflows/health-monitor.yml` → exit code `0`.
- Ручная проверка: триггеры, job, env URL, curl-проверки, JSON assertions, `permissions: contents: read` присутствуют.

## Риски / долги
- Workflow проверяет живой production URL; падения возможны при реальном сбое/деплое (ожидаемое поведение).
- Для JSON-проверки используется `jq` (есть на `ubuntu-latest`).
- Канал уведомлений не настроен — падения видны в GitHub Actions.

## Статус
- [x] Готово к QA/review
- [ ] Готово к merge

## Следующий владелец
- Оркестратор / QA агент: подтвердить критерии приёмки и интегрировать в `main`.
