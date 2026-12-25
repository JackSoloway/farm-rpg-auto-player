# API фермы и цикл FarmWorker

[Карта тестов](../README.md) · [Реализация](../../backend/farm/README.md) · [Протокол](task.md) · [Снимок грядок](state.md)

## [FarmControllerTest](../../../src/test/java/org/example/farm/FarmControllerTest.java)

MockMvc использует фильтры Spring Security, JWT приложения, H2 в памяти и откат транзакции после каждого теста. Игровая сессия не создаётся. [Число запросов сервиса](crop.md) измеряется отдельно от авторизации.

| Метод | Условия и ожидаемый результат |
|---|---|
| `requiresApplicationLogin` | Анонимный GET /farm/crops возвращает 401. |
| `returnsEmptyArrayForAdmin` | Администратор получает 200 и пустой массив при отсутствии культур. |
| `playerReadsSortedPublicFieldsWithoutGameLogin` | После flush и очистки контекста игрок получает Cotton перед Potato. У Cotton два варианта с множителем 1 по имени, затем вариант с множителем 10 без покупки. Проверяются строгий JSON, ID, адреса иконок, порядок двух выпадений, пустые списки и отсутствие служебных полей. |

## [FarmWorkerTest](../../../src/test/java/org/example/farm/FarmWorkerTest.java)

В офлайн-сценариях `FakeContext` направляет операции к `FakeGame`. Журнал `calls` фиксирует порядок действий. Обычно свободны четыре грядки, рост длится 3 с, сбор зачисляет до двух единиц в пределах лимита. `FakeTime` двигает часы без сна. При сборе проверяется дополнительное ожидание 5–10 с. Интервал опроса занятой фермы — 7 с.

| Метод | Условия и ожидаемый результат |
|---|---|
| `alreadyReachedStockDoesNotTouchSeedsOrPlotsAndCannotRunTwice` | Запас 12 при цели ReachStock(10) завершает запуск после лимита и запаса с TARGET_REACHED. Повторный run даёт IllegalStateException. |
| `everyGoalCompletesAtCapacityEvenWhenRequestedAmountIsLarger` | При полном инвентаре все три цели завершаются с INVENTORY_FULL без чтения семян и грядок. |
| `growAmountIgnoresInitialStockAndRunsSeveralFullCycles` | Начальный запас 50, одно семя и GrowAmount(3). Две полные посадки с покупками 3 и 4 дают сбор 4 и запас 54. |
| `unavailablePurchaseStopsBeforeSelectionWhenSeedsAreMissing` | Покупка запрещена, на четыре грядки есть 0 или 3 семени. Остановка с INSUFFICIENT_SEEDS до выбора семян. |
| `plantsNonPurchasableSeedsAndCountsOnlyActualHarvestBeforeRunningOut` | Четыре непокупаемых семени с множителем 10 дают фактический сбор 2. При цели 3 следующий цикл завершается с INSUFFICIENT_SEEDS. |
| `enoughSeedsSkipsPurchaseButStillSetsSeedsBeforePlanting` | При 20 семенах покупка пропущена. Выбор семян предшествует посадке четырёх грядок. |
| `reachingCapacityDuringGrowthStillHarvestsBeforeCheckingGoal` | Инвентарь заполнен во время роста. Своя посадка собрана один раз с зачислением 0, затем получен INVENTORY_FULL. |
| `fillsInventoryAcrossCyclesAndCountsOnlyCreditedHarvest` | Лимит 3 достигнут за два сбора. Суммарно учтены только три зачисленные единицы. |
| `waitsForForeignCropToBeRemovedAndRefreshesSeedStockAfterWaiting` | Сначала занята одна грядка, затем все, затем ни одной. После двух интервалов перечитываются цель и запасы. Появившиеся 10 семян исключают покупку. Собран только свой урожай. |
| `noPlotsFailsWithoutBuyingOrBusyLooping` | Снимок без грядок даёт GAME_REJECTED без покупки и повторного опроса. |
| `cancelledBeforeStartDoesNotSendRequests` | Отмена до запуска даёт состояние и причину CANCELLED. Журнал пуст. |
| `cancellationDuringForeignCropWaitStopsPolling` | Отмена во сне при занятой ферме прекращает опрос после первого чтения. |
| `cancellationDuringGrowthDoesNotPretendToRollbackPlanting` | Отмена во время роста даёт CANCELLED. Посадка остаётся на ферме, сборов нет. |
| `purchaseTimeoutIsUnknownAndIsNeverRetried` | Потеря ответа покупки четырёх семян даёт ACTION_RESULT_UNKNOWN без повтора. |
| `rejectedSeedSelectionPreventsPlanting` | Явный отказ при выборе семян даёт GAME_REJECTED. Посадка не выполняется. |
| `malformedInventoryStopsBeforeAnyMutation` | Отрицательный запас в подмене даёт INVALID_RESPONSE до первого изменения игры. |
| `zeroHarvestWithoutCompletionDoesNotBuyForever` | Нулевой сбор при недостигнутой цели даёт GAME_REJECTED после первого сбора. |
| `realGameSeedsBuying` | **Пустой метод.** Помечен @Test, действий и утверждений нет. |
| `realGameSeedsFarming` | **Отключён.** Реальный аккаунт, морковь, FillInventory и порция сока 1. При выполнении ожидается COMPLETED. См. [ручные операции](../fixtures.md). |

**Пробелы.** В обычных сценариях настройки ускорителя отсутствуют. Нужны изолированные проверки достаточного и недостаточного запаса сока, повреждённого ответа и пересчёта времени после успешного ускорения. Также нет проверки насыщения счётчика при переполнении long.
