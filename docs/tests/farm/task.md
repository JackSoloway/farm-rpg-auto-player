# HTTP-задачи фермы

[Карта тестов](../README.md) · [Протокол](../../backend/farm/task.md) · [Снимок грядок](state.md)

Контекст получает тестовую сессию с разными ID игрока и фермы, нулевую задержку и таймаут 20 с. `StubGameHttpClient` записывает запросы. Для потери ответа подставляется клиент, бросающий IOException. Реальные действия в игре не выполняются.

В таблице «исход неизвестен» означает `ACTION_RESULT_UNKNOWN`. Для неподтверждённых покупок, выбора семян, посадки и сбора проверяется отсутствие повторной отправки.

## [FarmHttpTasksTest](../../../src/test/java/org/example/farm/FarmHttpTasksTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `taskBuildsRequestAndParsesInjectedHttpResponse` | GET инвентаря с cookies и таймаутом получает лимит 1,234 в HTML. Ожидается число 1234. |
| `stubReturnsSameSuppliedResultAndRecordsRequestsWithoutSending` | Два вызова заглушки возвращают один и тот же объект ответа 302. Список запросов содержит обе записи и защищён от изменения. |
| `buySeedsReturnsRequestedQuantityOnSuccess` | Для семян 20 и количества 2 отправлен POST buyitem без тела. Точный ответ success возвращает 2. |
| `buySeedsDoesNotConfirmUnknownResponsesOrRetry` | Пустое тело, no access, HTML с success или unsuccessful при 200 оставляют исход покупки неизвестным. |
| `buySeedsDoesNotAcceptSuccessBodyWithFailedHttpStatus` | HTTP 500 с success оставляет исход покупки неизвестным. |
| `setSeedsBuildsGetRequestAndAcceptsEmptyResponse` | GET setfarmseedcounts с ID 12 и числовым cachebuster без тела получает 200 с пустым телом. Ожидается true. |
| `setSeedsUsesSeedItemIdInsteadOfPlantingIdentifier` | При ID семян 20 и строке посадки с посторонним параметром в запросе используется ID семян 20. |
| `setSeedsDoesNotConfirmUnexpectedBodiesOrRetry` | Текст success, отказ, HTML, пробел и перевод строки оставляют исход выбора неизвестным. |
| `setSeedsDoesNotAcceptUnexpectedStatusWithEmptyBody` | Пустое тело при 204, 302, 403 или 500 оставляет исход выбора неизвестным. |
| `setSeedsTreatsLostGetResponseAsUnknownMutationWithoutRetry` | Потеря ответа на изменяющий GET даёт неизвестный исход после одного вызова. |
| `plantSeedsPostsAllPlotsAndParsesGrowthSeconds` | POST plantall для фермы 7654321 без тела. Ответ Peppers со временем 60 даёт две грядки и 60 с роста. |
| `plantSeedsRequiresExactIdentifierWithoutRetry` | Ожидается Cotton, получено Mega Cotton и 34560 с. Исход неизвестен. |
| `plantSeedsWithoutIdentifierStillValidatesResponseFormat` | При null вместо идентификатора Mega Cotton и 34560 с допустимы, пустое имя оставляет исход неизвестным. |
| `plantSeedsAcceptsInstantGrowth` | Peppers с нулём секунд даёт результат немедленного роста. |
| `plantSeedsDoesNotConfirmMalformedResponsesOrRetry` | Отсутствующие части, лишний разделитель, HTML, отрицательные, дробные и слишком большие секунды оставляют исход неизвестным. |
| `plantSeedsDoesNotAcceptGrowthTimeWithFailedHttpStatus` | HTTP 500 при корректном имени и времени оставляет исход посадки неизвестным. |
| `harvestPostsAllPlotsAndParsesCropQuantity` | POST harvestall для фермы 7654321 без тела. Успешный JSON с количеством 8 для урожая 11 даёт сбор 8. |
| `harvestCountsOnlyRequestedCropRegardlessOfDropOrder` | Первым идёт предмет 99 в количестве 100, затем урожай 10 в количестве 8. Засчитывается только 8. |
| `harvestAcceptsZeroAndLongQuantities` | Количество 0, три миллиарда и Long.MAX_VALUE возвращаются без потери точности. |
| `harvestDoesNotConfirmMalformedOrIncompleteResponsesOrRetry` | Неверный JSON, отказ, отсутствие нужного урожая или qty, лишний объект и повтор ключа qty оставляют исход неизвестным. |
| `harvestRejectsInvalidQuantities` | Отрицательные, дробные, строковые, логические, составные значения, null и переполнение long оставляют исход неизвестным. |
| `harvestDoesNotAcceptSuccessBodyWithFailedHttpStatus` | HTTP-ошибка с успешным JSON оставляет исход сбора неизвестным. |
| `missingMalformedAndZeroLimitsAreFailures` | Форма входа, знак вопроса и нулевой лимит дают INVALID_RESPONSE. |
| `failedHttpStatusIsNotParsedAsSuccess` | HTTP 500 при корректном лимите 500 даёт HTTP_ERROR. |
| `injectedTransportFailureStopsReadWithoutRetry` | IOException при чтении инвентаря даёт TRANSPORT_ERROR после одного вызова. |
| `lostOrUnparseableMutationResponseHasUnknownOutcome` | Для тестовой операции изменения потеря ответа, HTTP 500 и ошибка парсера дают одинаковый неизвестный исход. |
| `confirmedGameRejectionIsPreserved` | Тестовый парсер явно сообщает о нехватке денег. GAME_REJECTED сохраняется, отправлен один запрос. |

**Пробелы.** Последний пример проверяет передачу ошибки контекстом. Распознавание отказа конкретной игрой в `BuySeedsTask` он не проверяет. Нет прямых тестов ответа `GetItemQuantityTask` и запроса `usevjuice`.
