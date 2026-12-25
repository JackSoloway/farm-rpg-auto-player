# api/auth — запросы форм

[auth.ts](../../../frontend/src/api/auth.ts) · [Формы](../pages/README.md) · [Контракты сервера](../../api.md)

Функции отправляют POST с JSON `{username, password}` и ожидают JSON. Пароли не сохраняются в `Session`.

| Функция | Результат | Особенности |
|---|---|---|
| `registerAccount(username, password)` | `Promise<RegisterResult>` | Возвращает имя и роль. Успешный JSON приводится к типу без дополнительной проверки |
| `loginAccount(username, password)` | `Promise<Session>` | `readSession` проверяет непустой токен, строковые имя и роль. Берёт `Role`, при отсутствии — `role`. 401 даёт сообщение о неверных реквизитах |
| `loginGameAccount(username, password, token)` | `Promise<void>` | Передаёт JWT приложения. Для успешного ответа проверяет Content-Type JSON, тело не читает. 403 предлагает повторить вход в приложение |

`RegisterError` и `LoginError` содержат `status`. Сетевой сбой даёт 0. `readError` отдельно распознаёт 409, затем пытается извлечь строку `error`. Для игрового входа при 5xx показывается общее сообщение.

Опрос игровой сессии и оба запроса обновления каталога выполняются непосредственно в компонентах. При изменении заголовков или формата ошибок проверь также `GameAccess` и `RefreshItemsButton`.
