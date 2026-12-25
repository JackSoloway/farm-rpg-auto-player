# Контекст задач

[Карта тестов](../README.md) · [TaskContext](../../backend/worker/task.md)

## [TaskContextTest](../../../src/test/java/org/example/worker/task/TaskContextTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `snapshotsCookieAndFarmIdFromSameSession` | После создания контекста изменены ID и cookies в исходной сессии. Контекст сохраняет прежние cookies и ID фермы 456. |
| `farmTasksRejectMissingFarmIdBeforeSending` | Контекст с одними cookies или старой сессией без ID даёт `NOT_CONFIGURED` для чтения фермы, посадки и сбора. Журнал HTTP пуст. |
| `compositeTasksShareRequestDelayAndRunOnCallingThread` | Вложенные задачи работают в вызывающем потоке. При длительности запроса 1 с и паузе 2 с старты приходятся на 0 и 3 с, итог 20. |
| `longWaitAlreadySatisfiesRequestDelay` | Ожидание 5 с уже покрывает интервал 2 с. Дополнительной задержки нет. |
| `requestFailuresAreTypedWithoutAutomaticRetries` | IOException при чтении даёт `TRANSPORT_ERROR`, при изменении — `ACTION_RESULT_UNKNOWN`. |
| `interruptedMutationPreservesUnknownOutcomeAndInterruptFlag` | Прерывание изменяющего запроса оставляет `ACTION_RESULT_UNKNOWN` и установленный флаг прерывания. |
| `interruptedWaitCancelsAndRestoresInterruptFlag` | Прерывание сна в `WaitTask` даёт `CANCELLED` и восстанавливает флаг потока. |

**Пробелы.** Отдельно не проверены отрицательные интервалы, неположительный таймаут и исключение произвольной задачи вне HTTP-вызова. Отмена в цикле описана в [FarmWorkerTest](../farm/README.md).
