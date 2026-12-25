# farm.task — протокол фермы

[Исходники](../../../src/main/java/org/example/farm/task) · [Цикл](README.md) · [Обработка сбоев](../worker/task.md)

## Чтение

`GetInventoryLimitTask` извлекает положительный `Long` из `inventory.php`. `CheckFarmGoalTask` объединяет лимит с результатом `GetItemQuantityTask`. Смысл цели определён в описании цикла.

`GetFarmStateTask` читает разметку `xfarm.php` и состояние `worker.php?go=farmstatus` по ID фермы. Проверяет структуру рядов, координаты, отсутствие повторов и соответствие числа занятых ячеек. `FarmState` проверяет итоговые счётчики и копирует строки массива при создании и чтении.

- Четыре колонки. Игровая грядка 11 соответствует `seedBeds[0][0]`. `null` означает свободную грядку.
- `SeedBed(seedItemId, growTime)` хранит секунды до созревания. Отрицательное время означает уже созревшую посадку. `maxGrowTime` равен максимуму по занятым грядкам либо нулю при пустой ферме.
- `WaitForFarmAvailableTask` повторяет чтение через интервал до полного освобождения. Созревшие чужие посадки остаются занятыми. При отсутствии грядок — `GAME_REJECTED`.

## Изменяющие операции worker.php

| Задача | Операция | Условие подтверждения |
|---|---|---|
| `BuySeedsTask` | `buyitem` | Точное тело `success`. Возвращает запрошенное положительное количество |
| `SetSeedsTask` | `setfarmseedcounts` | HTTP 200 с пустым телом |
| `PlantSeedsTask` | `plantall` | Непустое имя, вертикальная черта и секунды роста. Известный `plantingId` сравнивается целиком. `PlantingResult` берёт число грядок из запроса задачи |
| `HarvestTask` | `harvestall` | JSON с `result=success` и неотрицательным целым `drops.<cropItemId>.qty` в диапазоне long. `HarvestResult.collected` уже учитывает множитель игры |

Неподтверждённые ответы этих четырёх операций дают `ACTION_RESULT_UNKNOWN` без повтора. Дополнительные выпадения не входят в счётчик воркера.

## veggieJuiceBooster

[UseVeggieJuiceBoosterTask](../../../src/main/java/org/example/farm/task/veggieJuiceBooster/UseVeggieJuiceBoosterTask.java) проверяет запас по `VeggieJuiceBoosterTaskSettings(amountToUse, itemId)`. Если порции не хватает, возвращает `false` без траты. Иначе отправляет `usevjuice`. Только JSON с `status=success` даёт `true`. При ошибке разбора Jackson задача возвращает `false`, что само по себе не доказывает отсутствие списания.

Сейчас ускорение отключается передачей `null` вместо настроек. Проверки `amountToUse ≤ 0` и общего лимита в этом пути пока нет. Согласованное поведение см. в [плане](../../plans/001-farm.md).

Проверки — `FarmHttpTasksTest`, `GetFarmStateTaskTest` и [пример зрелой фермы](../../../src/test/resources/farm/ripe-farm.html).
