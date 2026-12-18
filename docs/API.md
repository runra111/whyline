# API: договор между частями A и B

Часть A пишет движок (`src/index.js`, `src/lib/`), часть B — интерфейс (`src/frontend/`).
Интерфейс общается с движком только через функции ниже. Если формат нужно поменять —
сначала меняем этот файл и договариваемся, потом код.

## Функции резолвера (вызываются из интерфейса через `invoke`)

```js
import { invoke } from '@forge/bridge';
const report = await invoke('getIssueWhy', {});          // ключ задачи берётся из контекста панели
const report = await invoke('getIssueWhy', { issueKey: 'SHOP-42' });
const report = await invoke('explainCommits', { commits: 'a1b2c3d SHOP-42 add retry', filePath: 'src/pay.js' });
const report = await invoke('searchDecisions', { query: 'payment retry', projectKey: 'SHOP' });
```

Все три возвращают **WhyReport**.

## WhyReport

```ts
type WhyReport = {
  query: object;            // что спрашивали (для отладки, интерфейс не показывает)
  issues: Issue[];          // задачи Jira, найденные по ключам и ссылкам
  pages: Page[];            // страницы Confluence, связанные с задачами
  decisions: Decision[];    // найденные решения, интерфейс сортирует сам: новые сверху
  warnings: string[];       // показать жёлтой плашкой, если не пусто; замены, отмеченные в status, сюда не попадают
};

type Issue = {
  key: string;              // "SHOP-42"
  summary: string;
  status: string;           // "Done", "In Progress", "Won't do" ... на языке пользователя Jira
  statusCategory?: string;  // "new" | "indeterminate" | "done", от языка не зависит
  url: string;
  assignee?: string;
  updated?: string;         // ISO 8601
};

type Page = {
  id: string;
  title: string;
  url: string;
  excerpt?: string;         // 1–2 предложения
};

type Decision = {
  text: string;             // само решение с причиной, одно-два предложения
  context?: string;         // 1–2 предложения сразу после решения, обычно причина
  sourceType: 'jira-description' | 'jira-comment' | 'confluence';
  sourceTitle: string;      // "SHOP-57 comment", "ADR-007: ..."
  sourceUrl: string;
  author?: string;
  date?: string;            // ISO 8601
  confidence: number;       // 0..1, ниже 0.5 — показывать бледнее с пометкой "possible"
  issueKey?: string;        // задача, из которой взято решение (нет у страниц Confluence)
  status?: 'replaced' | 'cancelled';         // более поздняя задача или страница заменила или отменила его
  replacedBy?: { label: string; url: string }; // кто заменил: "SHOP-10" или название страницы
};
```

Пример: [`demo/mock/why-report.json`](../demo/mock/why-report.json).

## Инструменты MCP / действия Rovo (часть A)

| Ключ | Входные данные | Ответ |
|---|---|---|
| `why-for-commits` | `commits` (строки `"<hash> <message>"`), `filePath?`, `question?` | текст |
| `why-for-issue` | `issueKey` | текст |
| `search-decisions` | `query`, `projectKey?` | текст |

Агенты получают тот же WhyReport, но в текстовом виде (`reportToText` в `src/lib/report.js`).
