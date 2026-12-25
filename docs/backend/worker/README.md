# worker — жизненный цикл

[Исходники](../../../src/main/java/org/example/worker) · [Контекст задач](task.md) · [Реализация фермы](../farm/README.md)

`Worker.run() → WorkerResult` атомарно переводит `NEW` в `RUNNING`, проверяет отмену и вызывает `runInternal()` в потоке вызывающего кода. Повторный или параллельный запуск того же объекта даёт `IllegalStateException`. Собственного потока, планировщика и очереди нет.

| Worker.State | CompletionReason | TaskError |
|---|---|---|
| `COMPLETED` | `TARGET_REACHED` или `INVENTORY_FULL` | отсутствует |
| `CANCELLED` | `CANCELLED` | код `CANCELLED` |
| `FAILED` | `ERROR` | ошибка задачи или `INTERNAL_ERROR` при неожиданном RuntimeException |

`WorkerResult.completed(reason)` и `failed(error)` собирают итог. `state()` доступен во время работы, `result()` до публикации результата возвращает `null`.

`cancel()` передаёт запрос контексту. Отмена кооперативная, контекст рассчитан на один поток. Нет гарантий мягкой остановки после сбора, отката действий или восстановления прогресса. Эти возможности обсуждаются в [плане фермы](../../plans/001-farm.md).

Проверки через конкретный воркер — `FarmWorkerTest`.
