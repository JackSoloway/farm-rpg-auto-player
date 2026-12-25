# gameHttp — запросы к игре

[Исходники](../../src/main/java/org/example/gameHttp) · [Контекст задач](worker/task.md) · [Разбор](stringParser.md)

`GameHttpConfig` создаёт `gameRequestTimeout` из `app.game.request-timeout` (переменная `GAME_REQUEST_TIMEOUT`, по умолчанию 30 с) и клиент `RealGameHttpClient`.

- `GameRequests.builder(URI, GameCookie, Duration) → HttpRequest.Builder` добавляет заголовки и таймаут. Общие `app.game.headers.*` читаются статически из classpath `application.properties`. Заголовок Cookie передаётся отдельно для каждой сессии. Для текстовых ответов выставлен `Accept-Encoding: identity`.
- `GameHttpClient.send(HttpRequest) → GameHttpResult(statusCode, body)` может выбросить `IOException` или `InterruptedException`. `success()` означает 2xx. Решение о допустимости других кодов принимает вызывающий модуль, например [каталог](items/README.md) принимает тело 302.
- `RealGameHttpClient` не следует перенаправлениям и не повторяет вызов на уровне приложения. Таймаут запроса имеет приоритет над общим. Ожидание future охватывает чтение всего тела, поскольку таймаута до получения заголовков недостаточно.
- `StubGameHttpClient(GameHttpResult)` возвращает фиксированный ответ и даёт снимок отправленных запросов через `requests()`.

Отдельные клиенты используются для [входа](gameAuth.md) и скачивания иконок. Изменения общего клиента на них автоматически не распространяются. Проверки — `GameRequestsTest` и `RealGameHttpClientTest`.
