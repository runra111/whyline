# Демо-история: Northwind Shop

> Черновик для Арнура. Сам текст задач, страниц и коммитов — на английском (он попадёт в видео),
> пояснения — по-русски.

## Коротко

Northwind Shop — небольшой интернет-магазин чая и кофе. Команда из четырёх человек.
Осенью 2026 они подключили платёжный сервис **PayCore** (вымышленный), к «Чёрной пятнице»
добавили повторы платежей, получили инцидент с двойными списаниями и переделали повторы.

Главная «странная» строка в `whyline-demo-shop`:

```js
// src/payments/paycore.js
const MAX_RETRIES = 3;
```

Вопрос зрителя: *почему 3, а не 5 или 1? И почему не повторять отказ по карте?*
Ответ, который собирает WhyLine:

1. **SHOP-8**: сначала было 5 повторов с паузой 1 с, чтобы пережить сбои PayCore на «Чёрной пятнице».
2. **SHOP-9**: из-за этого 17 заказов списали дважды. Запрос не дождался ответа у нас, но прошёл у PayCore.
3. **SHOP-10 + ADR-007**: решили делать **3 повтора** с растущей паузой (200/400/800 мс) и **одним
   ключом идемпотентности на заказ**. Причины: страница оплаты ждёт максимум 3 с, а по логам
   99,6% временных ошибок проходят к третьей попытке.
4. **SHOP-12 → SHOP-13**: предлагали повторять «недостаточно средств». Идею **отменили**:
   платёжные системы помечают повторные попытки по отклонённой карте → жёлтая плашка.

## Люди

| Имя | Роль | Кто в Jira |
|---|---|---|
| Dana Kim | tech lead, автор ADR | Арнур |
| Leo Novak | backend, платежи | напарник |
| Marcus Reyes | SRE, разбор инцидентов | Арнур |
| Priya Shah | frontend, корзина и письма | напарник |

> В Jira у нас всего два аккаунта, поэтому «авторы» распределяются между нами двумя. Чтобы в
> панели были видны все четыре имени, можно подписывать решения в тексте
> («— Dana, tech lead»). **Вопрос к Арнуру:** откуда движок берёт `author` — из автора
> комментария или из текста?

## Jira, проект `SHOP` (15 задач)

Номера идут подряд: `SHOP-1` … `SHOP-15`, если создавать задачи в этом порядке.

| Ключ | Название | Статус | Тип | Зачем она в истории |
|---|---|---|---|---|
| SHOP-1 | Set up Northwind Shop storefront (Express + static pages) | Done | Task | фон |
| SHOP-2 | Product catalog with search by name and origin | Done | Story | фон |
| SHOP-3 | Keep the cart in localStorage | Done | Story | решение: корзина в браузере, а не на сервере |
| SHOP-4 | Choose a payment provider | Done | Task | решение: PayCore → ADR-005 |
| SHOP-5 | Integrate PayCore checkout | Done | Story | фон для платежей |
| SHOP-6 | Discount codes at checkout | Done | Story | решение: скидку считает сервер |
| SHOP-7 | Black Friday load test | Done | Task | нашли 4% ошибок 429/503 от PayCore |
| SHOP-8 | Retry failed PayCore requests | Done | Story | **решение A: 5 повторов, пауза 1 с** (потом заменено) |
| SHOP-9 | Incident: customers charged twice during Black Friday | Done | Bug | инцидент, ссылка на разбор |
| SHOP-10 | Payment retries: cap at 3 with backoff and idempotency keys | Done | Story | **главное решение** |
| SHOP-11 | Order confirmation emails | Done | Story | фон |
| SHOP-12 | Retry soft card declines (insufficient funds) | Won't do | Story | «возможное решение» (низкая уверенность) |
| SHOP-13 | Never retry card declines | In Progress | Story | **отменяет идею SHOP-12** |
| SHOP-14 | Cache cart totals on the server | To Do | Story | фон, бэклог |
| SHOP-15 | Move payment retries to a background queue | To Do | Story | открытый вопрос, «пока оставляем 3» |

Связи (issue links): SHOP-8 *is caused by* SHOP-7; SHOP-9 *is caused by* SHOP-8;
SHOP-10 *fixes* SHOP-9; SHOP-13 *supersedes* SHOP-12; SHOP-15 *relates to* SHOP-10.

### Тексты ключевых задач

**SHOP-7 — Black Friday load test** (Marcus)
> Ran k6 against staging at 3× last year's peak. 4.1% of checkouts failed: PayCore answered
> `429 Too Many Requests` and `503` for a few seconds at a time. Everything else held.
>
> 💬 *Leo:* Most failures recover within a second. We should retry instead of showing the
> customer an error.

**SHOP-8 — Retry failed PayCore requests** (Leo)
> Black Friday is in two weeks and PayCore hiccups under load (see SHOP-7).
> **Decision:** retry failed PayCore requests up to 5 times with a fixed 1 s delay. It is the
> simplest thing that gets us through the peak; we can tune it afterwards.
>
> 💬 *Dana:* OK for Black Friday. Please log every retry so we can see how many we need.

**SHOP-9 — Incident: customers charged twice during Black Friday** (Marcus)
> 17 customers were charged twice on Nov 28. Our request timed out after 2 s, but PayCore had
> already processed the charge; the retry created a second one. Refunds issued.
> Review: *Incident review: duplicate charges on 2026-11-28*.
>
> 💬 *Marcus:* Root cause is retrying a non-idempotent call, not the number of retries.
> 💬 *Dana:* Agreed. Hotfix: retries off until SHOP-10 ships.

**SHOP-10 — Payment retries: cap at 3 with backoff and idempotency keys** (Dana)
> Replaces the policy from SHOP-8. Details in *ADR-007: Payment retry policy*.
> **Decision:** at most 3 retries, exponential backoff 200/400/800 ms with jitter, and every
> attempt sends the same `Idempotency-Key` (the order id). We chose 3 because the checkout page
> gives up after 3 s, and the retry logs from Black Friday show 99.6% of transient errors
> succeed by the third attempt; a 4th and 5th attempt bought almost nothing.
>
> 💬 *Marcus:* With the idempotency key, PayCore returns the original charge on a repeat, so a
> timeout can no longer turn into a double charge. Verified on staging.
> 💬 *Leo:* Only retry network errors, `429` and `5xx`. A `4xx` won't get better by itself.

**SHOP-12 — Retry soft card declines** (Leo, Won't do)
> 💬 *Leo:* Maybe we should also retry "insufficient funds" declines once after a minute, some
> customers top up their card right away?

**SHOP-13 — Never retry card declines** (Dana, In Progress)
> Cancels the idea from SHOP-12. **Decision:** never retry a card decline automatically, only
> network errors, `429` and `5xx`. Card networks limit repeated attempts on a declined card and
> PayCore flags merchants that do it; the customer should retry themselves with a clear message.

**SHOP-15 — Move payment retries to a background queue** (Leo, To Do)
> 💬 *Dana:* Not before Q1. Until then `MAX_RETRIES = 3` in `paycore.js` stays as is (ADR-007).

Остальные задачи (SHOP-1…6, 11, 14): 2–4 предложения описания и один комментарий с мелким
решением, чтобы панель на них тоже что-то показывала:
- SHOP-3: *Decision: keep the cart in localStorage, because we have no customer accounts yet.*
- SHOP-4: *Decision: PayCore over LedgerPay, because it settles in KZT and has idempotency keys.*
- SHOP-6: *Decision: the discount is always recalculated on the server; the client total is display only.*
- SHOP-14: *Open question, no decision yet* → пример панели без решений («ask Priya»).

## Confluence, пространство `ENG` (5 страниц)

1. **ADR-003: Cart stored in the browser.** Status: Accepted. Context / Decision / Consequences. → SHOP-3
2. **ADR-005: Payment provider — PayCore.** Сравнение PayCore и LedgerPay в таблице (комиссии, KZT, ключи идемпотентности). → SHOP-4
3. **ADR-007: Payment retry policy.** ⭐ главная страница. Status: Accepted, *supersedes the approach in SHOP-8*.
   Context (SHOP-7, SHOP-9), Decision (3 повтора, паузы, ключ, что повторяем), Alternatives
   (5 повторов; без повторов; очередь — см. SHOP-15), Consequences. Небольшая таблица из логов:
   попытка 1/2/3/4/5 → сколько ошибок прошло (88% / 97.1% / 99.6% / 99.7% / 99.7%).
4. **Incident review: duplicate charges on 2026-11-28.** Timeline, impact (17 orders, refunds),
   root cause, action items → SHOP-10, SHOP-13.
5. **Meeting notes: checkout sync 2026-12-02.** Участники, «Decisions: adopt ADR-007; do not
   retry declines (Leo to close SHOP-12)», «Action items».

## Git: `whyline-demo-shop` (публичный, ~40 коммитов)

Небольшой магазин на Node.js + Express. Даты коммитов задаём через `GIT_AUTHOR_DATE` /
`GIT_COMMITTER_DATE`, чтобы история шла с октября по декабрь 2026.

```
src/
  server.js            catalog.js        cart.js (+ public/cart.js)
  discounts.js         emails.js
  payments/
    paycore.js         ← MAX_RETRIES = 3, isRetryable(), idempotency key
    backoff.js
test/
  payments.test.js     discounts.test.js
```

Порядок коммитов (по задачам):

| Задача | Коммитов | Примеры сообщений |
|---|---|---|
| — | 3 | `Initial commit`, `Add eslint and prettier`, `Add README` |
| SHOP-1 | 3 | `SHOP-1 Express server with static pages` |
| SHOP-2 | 4 | `SHOP-2 Product catalog endpoint`, `SHOP-2 Search by name and origin` |
| SHOP-3 | 3 | `SHOP-3 Keep cart in localStorage` |
| SHOP-4/5 | 5 | `SHOP-5 PayCore client`, `SHOP-5 Checkout endpoint` |
| SHOP-6 | 3 | `SHOP-6 Discount codes, recalculated on the server` |
| SHOP-8 | 2 | `SHOP-8 Retry PayCore requests 5 times with 1s delay` ← `MAX_RETRIES = 5` |
| SHOP-9 | 1 | `SHOP-9 Hotfix: disable payment retries` |
| SHOP-10 | 4 | `SHOP-10 Exponential backoff with jitter`, `SHOP-10 Send idempotency key on every attempt`, **`SHOP-10 Cap payment retries at 3 (ADR-007)`** ← `MAX_RETRIES = 3`, `SHOP-10 Tests for retry policy` |
| SHOP-11 | 3 | `SHOP-11 Order confirmation email` |
| SHOP-13 | 2 | `SHOP-13 Never retry card declines` ← меняет `isRetryable()` рядом с MAX_RETRIES |
| — | 3 | `Fix typo in README`, `Bump express`, `Format code` |

Итого ~40. Важно: `git blame` строки `MAX_RETRIES = 3` указывает на коммит SHOP-10, а
`git log -L` по этой строке показывает и SHOP-8, и SHOP-9. Поэтому WhyLine находит всю цепочку.

## Как это видно в демо

1. Открываем `paycore.js` и видим `MAX_RETRIES = 3`. Вопрос: «а почему 3?»
2. Задача SHOP-10 в Jira: панель WhyLine показывает решение из ADR-007, комментарии Marcus и Leo,
   жёлтую плашку «SHOP-12 cancelled by SHOP-13» и связанные SHOP-8/9/13/15.
3. Rovo: «Why do we retry payments 3 times?» → тот же ответ.
4. Claude Code через MCP: «why is MAX_RETRIES 3 here?» → тот же ответ со ссылками.

## Открытые вопросы к Арнуру

- [ ] Нумерация 1–15 подходит? (`SHOP-42` из примеров потребовал бы 41 пустую задачу.)
- [ ] Авторы: два аккаунта на четверых персонажей. Как поступаем?
- [ ] Можно ли импортировать задачи из CSV (с датами создания и комментариями), или создаём руками/через REST API?
- [ ] PayCore и LedgerPay — вымышленные названия, ок?
