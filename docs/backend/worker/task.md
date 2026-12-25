# worker.task — выполнение задач

[Исходники](../../../src/main/java/org/example/worker/task) · [Worker](README.md) · [Транспорт](../gameHttp.md)

Реализация `Task<T>` определяет `run(TaskContext)`. Для вызова с проверкой отмены используй `execute(context) → TaskResult<T>`. Результат — `Success(value)` или `Failure(TaskError)`. Неожиданное исключение времени выполнения становится `INTERNAL_ERROR`. `TaskContext.execute(task)` распаковывает результат через `requireValue()` и передаёт ошибку наверх как `TaskFailureException`.

## Один контекст на запуск

Передаются клиент, cookies или `GameSession`, задержка между запросами и положительный таймаут. Для операций с фермой нужен положительный `farmId`, иначе `NOT_CONFIGURED`. `requestBuilder(URI)` использует таймаут контекста, перегрузка принимает отдельный `Duration`.

`request(HttpRequest, boolean changesGame, Function<GameHttpResult,T>)` проверяет 2xx и вызывает парсер. Интервал отсчитывается от конца предыдущего вызова, включая неудачный. Признак изменения зависит от смысла запроса, даже GET выбора семян изменяет игру.

| Сбой | Чтение | Изменение игры |
|---|---|---|
| IOException | `TRANSPORT_ERROR` | `ACTION_RESULT_UNKNOWN` |
| Прерывание во время отправки | `CANCELLED` | `ACTION_RESULT_UNKNOWN` |
| HTTP вне 2xx | `HTTP_ERROR` | `ACTION_RESULT_UNKNOWN` |
| Ошибка разбора `INVALID_RESPONSE` | `INVALID_RESPONSE` | `ACTION_RESULT_UNKNOWN` |

Контекст не повторяет запросы. При неизвестном результате действие могло состояться. Явные ошибки вроде `GAME_REJECTED` передаются вызывающему коду.

`WaitTask(Duration)` вызывает `waitFor`. `WaitSupport` даёт монотонное время и сон, заменяемые в тесте. Проверка отмены выполняется до сна и после отрезков до 100 мс. Прерывание восстанавливает флаг потока.

`GetItemQuantityTask(long itemId) → Long` читает `item.php` по положительному игровому ID через [HTML-парсер](../stringParser.md). Отсутствие значения — ошибка. Нулевой запас допустим.

Проверки — `TaskContextTest` и `FarmHttpTasksTest`.
