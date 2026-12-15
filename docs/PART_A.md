# Часть A — движок, MCP и Rovo-агент

## Статус на 16 декабря
- Приложение зарегистрировано. На `one-atlas-wegs` (Jira и Confluence) стоит только production 2.0.0, версия development оттуда удалена 16.12.2026.
- Движок работает на живых данных: задача + комментарии + связанные задачи + страницы Confluence.
- Демо-данные из `demo/STORY.md` на сайте: проект `SHOP` (SHOP-1…15), пространство `ENG` (5 страниц).
- Проверено вживую: панель в SHOP-10; Rovo-агент отвечает со ссылками на вопросы «почему 3 повтора»,
  «повторять ли отказ по карте» и «можно ли поднять MAX_RETRIES до 5» (по коммитам), а про SHOP-14
  честно говорит, что решения нет.
- Внешний MCP включён в Atlassian Administration (Connected apps → whyline → Tools: Enabled).
  Адрес `https://mcp.atlassian.com/forge/f35e51e7-18bc-4c86-ac31-1a5d1b2446f6` отвечает 401 с
  OAuth-метаданными, то есть ждёт входа. `skills/whyline/SKILL.md` готов.
- Проверен вызов из Claude через внешний MCP: `why-for-commits`, `why-for-issue` и `search-decisions`
  возвращают решения, причины и ссылки на демо-данные.
- Production-версия 2.0.0 стоит на `kuyanovarnur` (Jira и Confluence). Панель по инструкции из README
  проверена на задачах KAN-4 и KAN-5. Ссылка для установки включена («Sharing with anyone»).
- На `one-atlas-wegs` в production проверены панель, Rovo-агент и все три MCP-инструмента из Claude.
- Чтобы снова смотреть там development: `forge install -e development -s one-atlas-wegs.atlassian.net -p jira` (и `-p confluence`). Перед съёмкой видео удалить.
- Не проверено: сама ссылка из чужого аккаунта, видимость в Rovo Studio.

Делают: Арнур + Claude. Файлы: `manifest.yml`, `src/index.js`, `src/lib/`, `skills/`, `test/`.

## Задачи по порядку

1. **Проверить самое рискованное (13–14 дек).** `forge register`, `forge deploy`, `forge install`
   на сайт разработчика. Убедиться, что инструменты `rovo:mcp` видны в Rovo Studio и вызываются.
   Если `rovo:mcp` не заработает — сразу сообщить, план B: только Rovo-агент.
2. **Движок (15–17 дек).** Для ключей задач:
   - читать задачу Jira: описание, комментарии, статус, исполнитель, связанные задачи;
   - находить страницы Confluence: ссылки в задаче (remote links) и упоминания ключа (CQL `text ~ "SHOP-42"`);
   - вытаскивать решения: сначала эвристика (`src/lib/decisions.js`), потом, если успеем, умнее;
   - отмечать, если более новое решение отменяет старое (`warnings`).
3. **Поиск по теме** `searchDecisions`: JQL `text ~ "..."` + CQL, та же обработка.
4. **Внешний MCP (19 дек).** Включить внешний доступ в Atlassian Administration, подключить
   `https://mcp.atlassian.com/forge/<appId>` к Claude Code и снять это на видео.
5. **`skills/whyline/SKILL.md`** — инструкция для сторонних агентов: перед изменением
   строк запусти `git blame`, передай коммиты в `why-for-commits`.
6. **Ссылка для установки жюри** и инструкция в README (20 дек).

## Готово, когда
- `npm test` зелёный, `forge lint` без ошибок;
- в Rovo-чате вопрос «Why do we retry payments 3 times?» даёт ответ со ссылками на демо-данные;
- Claude Code через MCP отвечает на тот же вопрос по `git blame` демо-репозитория.
