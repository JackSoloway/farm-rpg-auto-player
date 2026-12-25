# Игровой HTTP

[Карта тестов](README.md) · [Транспорт](../backend/gameHttp.md)

## [GameRequestsTest](../../src/test/java/org/example/gameHttp/GameRequestsTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `standaloneContextLoadsHeadersAndPreservesTimeoutOverride` | Контекст без Spring строит запрос с общими заголовками AJAX, языка, приоритета и кодирования. Переопределение 20 с на 5 с сохраняет заголовки. |
| `sharedHeadersDoNotShareCookiesBetweenRequests` | Два запроса получают только собственные cookies, анонимный обходится без них. User-Agent у всех одинаков. |

## [RealGameHttpClientTest](../../src/test/java/org/example/gameHttp/RealGameHttpClientTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `timesOutAfterHeadersAndPartialBody` | Сервер отправил заголовки 200 и часть тела, затем ждёт. Для фиксированной длины и chunked ожидается `HttpTimeoutException` при таймауте 2 с до завершения ответа. Защитный предел теста 6 с. |
| `returnsCompleteBodyAndPreservesErrorStatus` | HTTP 503 с двумя частями текста возвращает исходный статус и полное тело «Первая часть и конец». |
| `interruptionStopsWaitingForUnfinishedBody` | Прерывание потока после начала незавершённого ответа завершает ожидание с `InterruptedException` в пределах 3 с. |

**Пробелы.** Нет отдельного сценария с настоящим HTTP-перенаправлением и подсчётом обращений к целевому адресу. [Проверки каталога](items/README.md) подают готовый ответ 302.
