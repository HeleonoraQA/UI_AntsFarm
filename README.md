# Муравьиная ферма

Небольшой лендинг/дашборд на Next.js для наблюдения и управления колонией муравьёв: королева, солдаты и рабочие с именами, автоматический подсчёт численности и хранение состояния в локальном `data.json`.

## Запуск

```bash
npm install
npm run dev
```

Приложение будет доступно на [http://localhost:3000](http://localhost:3000).

## Деплой и production-контур

Деплой: [ants-farm.vercel.app](https://ants-farm.vercel.app)

> На Vercel изменения колонии не сохраняются между запросами/деплоями, так как `data.json` хранится в файловой системе рантайма. Для постоянного хранения нужно внешнее хранилище.

## Упаковка (Docker)

Проект упакован для запуска в контейнере:
- `Dockerfile` — multi-stage сборка (Node.js 20 Alpine): установка зависимостей → сборка Next.js (`output: standalone`) → production-запуск (`node server.js`).
- `docker-compose.yml` — сервис `app` с пробросом порта `3000:3000` и volume `./data.json:/app/data.json` для сохранения данных колонии между перезапусками контейнера.
- `.dockerignore` — исключает `node_modules`, `.next`, артефакты тестов/CI, `.env*` и служебные файлы из Docker-контекста.

Запуск:

```bash
docker compose up --build
```

После запуска приложение доступно на [http://localhost:3000](http://localhost:3000) (health check: [http://localhost:3000/api/health](http://localhost:3000/api/health)).

**Скриншот успешного запуска:**

![Успешный запуск после docker compose up --build](./screenshots/docker-compose-up.png)


### 1. Настройка независимого AI review-агента (CodeRabbit)

**Что сделано:**
В репозиторий проекта был интегрирован независимый AI-агент для код-ревью CodeRabbit. Агент настроен на автоматическую проверку каждого нового Pull Request (PR) на соответствие лучшим практикам, выявление уязвимостей, потенциальных багов и проблем с производительностью.

**Результаты работы:**
В ходе проверки первого PR (feat: add health endpoint) агент успешно проанализировал изменения и выявил критическую ошибку совместимости (Critical / Stability & Availability).
Агент обнаружил, что использование директивы `export const dynamic = "force-dynamic"` в файле `route.ts` конфликтует с включенной в проекте опцией `cacheComponents` (в Next.js 16.4.6). Это привело бы к падению сборки (build fails) и ошибкам в работе health check.

**Реакция на ревью:**
Ошибка была оперативно исправлена согласно рекомендации бота (директива удалена). После пуша исправлений CodeRabbit провел повторную проверку и подтвердил, что критических замечаний больше нет (Review completed / No issues found), разблокировав возможность слияния PR.

**Скриншоты:** см. папку [`screenshots/`](./screenshots/).

### 2. Создание тестового набора (unit-тесты с акцентом на error paths и граничные случаи)

**Что сделано:**
- Установлен и настроен Vitest для проекта (`vitest.config.ts`: `environment: "jsdom"`, React plugin, alias `@`; `vitest.setup.ts` с `@testing-library/jest-dom`).
- Добавлен скрипт запуска тестов: `npm test` (`vitest run`).
- Созданы unit-тесты для реальной логики проекта (в проекте нет `/api/ants`, поэтому покрыты `src/lib/*` и server actions):
  - `src/lib/ant-farm.test.ts` — расчёт статистики колонии и генерация ID (happy path + boundary).
  - `src/lib/ant-farm-store.test.ts` — нормализация/восстановление данных (`normalizeData`, fallback при отсутствии/повреждённом JSON).
  - `src/app/actions.test.ts` — server actions: валидация входных данных и обработка ошибочных сценариев.

**Результат:**
- `npm test` проходит успешно: **3 test files, 14 tests passed**.
- Покрыты error paths и граничные случаи: пустые/некорректные входные данные, невалидный тип муравья, удаление/переименование несуществующей записи, повреждённый/отсутствующий `data.json`, пустая колония и невалидные элементы данных.

### 3. Настройка e2e-контура для ключевых сценариев (Playwright)

**Что сделано:**
- Установлен и настроен Playwright (`@playwright/test`, Chromium).
- Добавлен `playwright.config.ts` с автоматическим запуском приложения через `webServer` (`npm run dev`, `http://localhost:3000`, `reuseExistingServer: !process.env.CI`, `timeout: 120000`).
- Добавлен e2e-спек `e2e/ant-farm.spec.ts` с 3 ключевыми пользовательскими сценариями:
  1. **Просмотр дашборда** — открытие главной страницы и проверка отображения статистики колонии (заголовок, блок «Сейчас на ферме», общее количество, показатели «Королева / Солдаты / Рабочие»).
  2. **Добавление муравья** — заполнение формы «Управление колонией» (имя + тип), подтверждение добавления и проверка появления нового муравья в списке.
  3. **Удаление муравья** — удаление муравья через диалог подтверждения и проверка, что запись исчезла из списка, а интерфейс обновился.

**Результат:**
- `npx playwright test` проходит локально: **3 passed**.
- Скриншоты/отчёт Playwright: см. папку [`screenshots/`](./screenshots/).

### 4. Интеграция CI/CD в GitHub Actions (линтер + юнит-тесты + e2e + npm audit)

**Что сделано:**
- Настроен workflow `.github/workflows/ci.yml`, запускаемый на `pull_request` в ветку `main`.
- Pipeline разбит на отдельные jobs:
  - `lint` — установка зависимостей (`npm ci`) и проверка линтером (`npm run lint`).
  - `test` — запуск юнит-тестов (`npm test`) после успешного `lint`.
  - `e2e` — установка браузеров Playwright и запуск e2e-тестов (`npx playwright test`) после успешного `test`; отчёт `playwright-report/` загружается как artifact (`actions/upload-artifact`, `if: always()`).
  - `audit` — проверка зависимостей на уязвимости (`npm audit --audit-level=high`).
- Для ветки `main` предусмотрена блокировка мерджа при падении обязательных проверок (Required status checks: `lint`, `test`, `e2e`).

**Результат:**
- CI автоматически запускается на каждый PR в `main`.
- При падении любого обязательного job мердж PR блокируется (кнопка merge недоступна до прохождения checks).
- В пайплайне отдельно контролируются качество кода (lint), корректность логики (unit tests), ключевые пользовательские сценарии (Playwright e2e) и безопасность зависимостей (`npm audit`).
- Подтверждение (скриншоты): [зелёный pipeline](./screenshots/ci-green-pipeline.png), [merge заблокирован при красном CI](./screenshots/pr-merge-blocked-red-ci.png).

### 5. Настройка health check и мониторинг

**Что сделано:**
- Добавлен liveness-endpoint `GET /api/health` (`src/app/api/health/route.ts`): возвращает `200` и JSON со статусом сервиса (`status`, `timestamp`, `uptimeSec`, `version`, `env`), заголовки `Cache-Control: no-store`.
- Добавлен readiness-endpoint `GET /api/health/ready` (`src/app/api/health/ready/route.ts`): проверяет доступность чтения данных приложения (`data.json`); при норме возвращает `200` (`ready`), при проблеме — `503` (`not_ready`).
- Настроен внешний мониторинг в **UptimeRobot** (free):
  - тип: **HTTPS**
  - URL: `https://ants-farm.vercel.app/api/health`
  - интервал проверки: **5 минут**
  - уведомления: **email**

**Результат:**
- Прод-сервис имеет выделенный health-check URL для ручной проверки и внешнего мониторинга.
- UptimeRobot регулярно пингует `/api/health` и показывает статус доступности прод-деплоя; при сбое настроено email-уведомление.
- Подтверждение: [скриншот дашборда UptimeRobot](./screenshots/uptimerobot-monitor.png).

### 6. Security-аудит: OWASP-проверка кода, аудит зависимостей

**Что сделано:**
- **Аудит зависимостей:** в CI (`.github/workflows/ci.yml`) настроен job `audit` с проверкой `npm audit --audit-level=high` на каждый PR в `main`; дополнительно добавлен `Dependabot` (`.github/dependabot.yml`) для авто-PR по обновлениям npm-зависимостей и GitHub Actions.
- **OWASP-проверка кода (SAST):** добавлен workflow CodeQL (`.github/workflows/codeql.yml`, `javascript-typescript`, `security-extended`) для автоматического анализа кода при PR/push в `main` и по расписанию.
- **Проверка секретов:** выполнена локальная проверка репозитория/истории git на утечки (private keys, токены GitHub/AWS/OpenAI, hardcoded passwords) — совпадений не найдено; в `.gitignore` исключены `.env*` и `*.pem`. В GitHub включены Secret scanning и Push protection.
- Проведён локальный security-аудит (npm audit + проверка секретов + ручной OWASP-обзор кода).

**Результат:**
- `npm audit`: уязвимостей не найдено (**0 vulnerabilities**).
- Секреты в репозитории/истории не обнаружены.
- По ручному OWASP-обзору критичных проблем в коде не выявлено (валидация входных данных, отсутствие XSS/`eval`, фиксированный путь к `data.json`, health endpoints без утечки чувствительных данных).
- Автоматические security-проверки настроены в репозитории (npm audit в CI, CodeQL workflow, Dependabot; Secret scanning/Push protection включены).

**Отчёт security-аудита (скриншот):**

![Security audit report](./screenshots/security-audit-report.png)

### 7. Сборка мини dev-team из агентов и параллельное выполнение задач проекта

**Что сделано:**
- Собрана мини dev-team из 3 ролей (1 оркестратор + 2 агента-специалиста) с фиксированными правилами, зонами ответственности и контекстом:
  - **Оркестратор (основная сессия):** декомпозиция цели, создание веток/worktrees, постановка задач, QA/review, интеграция, замер метрик.
  - **Агент A (Feature/API):** реализация задачи A в изолированном worktree.
  - **Агент B (QA/CI):** реализация задачи B в изолированном worktree, подготовка handoff.
- Настроены изолированные рабочие пространства (git worktrees):
  - `../AntsFarm-wt-task-a` → ветка `feat/task-a-ants-api`
  - `../AntsFarm-wt-task-b` → ветка `chore/task-b-health-monitor`
- Выполнены 2 реальные задачи проекта **параллельно**:
  - **Задача A:** добавлен API-эндпоинт `GET /api/ants` (данные колонии + статистика, безопасный error-path) и unit-тесты.
  - **Задача B:** добавлен фоновый workflow `.github/workflows/health-monitor.yml` (cron `*/30 * * * *` + `workflow_dispatch`) для проверки `/api/health` и `/api/health/ready`.
- Контекст передан через handoff-артефакты; каждый результат прошёл QA/review по чеклисту до интеграции в `main`.
- Настроен 1 фоновый workflow (cron health-monitor). Выполнен фактический замер «1 агент vs команда» (время + токены по сессиям из OpenCode DB).

**Созданные документы (ссылки и описание):**
- [`docs/team/GOAL.md`](./docs/team/GOAL.md) — цель прогона, состав ролей, описание задач A/B, критерии приёмки и QA-гейт.
- [`docs/team/HANDOFF_TEMPLATE.md`](./docs/team/HANDOFF_TEMPLATE.md) — шаблон handoff для передачи контекста между агентами (цель, изменения, проверка, риски, следующий владелец).
- [`docs/team/REVIEW_TEMPLATE.md`](./docs/team/REVIEW_TEMPLATE.md) — шаблон QA/review-чеклиста (критерии, находки, решение APPROVE/BLOCK).
- [`docs/team/HANDOFF-task-a.md`](./docs/team/HANDOFF-task-a.md) — handoff по задаче A: что реализовано в `GET /api/ants`, как проверялось, результаты и риски.
- [`docs/team/HANDOFF-task-b.md`](./docs/team/HANDOFF-task-b.md) — handoff по задаче B: параметры cron-workflow мониторинга, проверки и ограничения.
- [`docs/team/HANDOFF-baseline-single.md`](./docs/team/HANDOFF-baseline-single.md) — handoff baseline-прогона одним агентом (обе задачи последовательно от того же базового коммита).
- [`docs/team/REVIEW-task-a.md`](./docs/team/REVIEW-task-a.md) — QA/review задачи A (решение: **APPROVE**, блокеров нет).
- [`docs/team/REVIEW-task-b.md`](./docs/team/REVIEW-task-b.md) — QA/review задачи B (решение: **APPROVE**, блокеров нет).
- [`docs/team/METRICS.md`](./docs/team/METRICS.md) — фактический замер «1 агент vs команда» (wall-clock, токены по сессиям, выводы и ограничения).
- [`docs/team/metrics-team-run.txt`](./docs/team/metrics-team-run.txt) — сырая выгрузка метрик командного прогона (оркестратор + 2 агента).
- [`docs/team/metrics-baseline-single.txt`](./docs/team/metrics-baseline-single.txt) — сырая выгрузка метрик одиночного прогона.
- [`scripts/session-metrics.py`](./scripts/session-metrics.py) — скрипт выгрузки токенов/времени по сессиям из локальной OpenCode DB.

**Результат:**
- Обе задачи реализованы в отдельных worktrees/ветках, прошли QA/review и интегрированы в `main` без merge-конфликтов.
- Повторно выполнен baseline-прогон **одним агентом** от того же коммита (`08f392b`) с теми же критериями приёмки (отдельный worktree/ветка `chore/baseline-single-agent`).
- После интеграции проверки пройдены: `npm run lint` PASS, `npm test` PASS (4 файла / 17 тестов), `npm run build` PASS.
- В проекте появился фоновый cron-мониторинг прод health endpoints (`.github/workflows/health-monitor.yml`).

**Вывод о параллельной работе команды агентов (по фактическому замеру):**
- На этом небольшом объёме (2 независимые задачи) параллельная команда **не дала выигрыша по wall-clock**: команда — **~4 мин 11 сек** (3 сессии: оркестратор + 2 агента), одиночный агент — **~4 мин 08 сек** (1 сессия). Накладные расходы на оркестрацию (worktrees, промпты, review, интеграция) съели выигрыш от параллельного выполнения.
- По токенам команда оказалась дороже: **4 980 954 total tokens** (вкл. cache read; input/output/reasoning: 224 667 / 17 073 / 7 822) против **1 108 031** (input/output/reasoning: 61 327 / 5 622 / 4 026) у одного агента.
- Практический вывод: для маленьких задач эффективнее один агент; параллельная команда оправдана на более крупных/долгих независимых задачах, где время выполнения существенно превышает overhead на координацию.
