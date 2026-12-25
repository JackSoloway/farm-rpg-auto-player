# Справочник культур и роли предметов

[Карта тестов](../README.md) · [Сервис](../../backend/farm/crop.md) · [Схема](../../architecture/items.md)

`FarmCropTest` работает в транзакции на H2 с `ddl-auto=update`. Перед повторным чтением связей выполняются flush и очистка контекста. Для проверки ограничений используются прямые вставки JDBC.

## [FarmCropTest](../../../src/test/java/org/example/farm/crop/FarmCropTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `loadsSeedsAndDropsUsingInternalKeys` | Урожай 101 с семенами 201 и 202, у первых два выпадения. Проверяются обратные ссылки, очистка пробелов вокруг Carrot и внутренний ключ предмета в БД. |
| `fetchesAllRequestedRolesInOneStatement` | ID 101, 201, 301, 401, 999 и повтор 101 дают три роли по назначению и два пустых множества за один дополнительный SQL. Проверяются пустой вход и наличие роли у урожая. |
| `sharedDropHasOneRoleUntilLastLinkIsRemoved` | Выпадение 301 связано с двумя семенами. Оно выдаётся один раз, сохраняет роль после удаления первой связи и теряет после второй. Сам Item остаётся. |
| `enforcesUniqueItemsAndDropPairsAndForeignKeys` | Повтор предмета урожая, семян или пары семена–выпадение и ссылка на несуществующий предмет дают `DataIntegrityViolationException`. |
| `rejectsNonPositiveMultiplierBeforeAttachingSeed` | Множитель 0 в сущности и −1 в проекции дают `IllegalArgumentException`. Коллекция семян остаётся пустой. |
| `rejectsBlankPlantingId` | Строка из пробелов вместо идентификатора посадки отклоняется до добавления семян к культуре. |

`FarmCropServiceTest.prepareCatalog` создаёт общие данные в отдельной транзакции. Морковь 101 имеет семена 201 и 202, кукуруза 102 — 203, картофель 103 без семян. Выпадение 301 общее для 201 и 203, выпадение 302 только у 201. H2 использует `create-drop`, `open-in-view=false`. Чтение нужных связей после выхода из сервиса позволяет обнаружить неполные графы.

## [FarmCropServiceTest](../../../src/test/java/org/example/farm/crop/FarmCropServiceTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `groupsCatalogWithSharedDropsInTwoQueries` | `readCatalog()` возвращает три культуры, общее выпадение 301 у двух видов семян, 302 только у 201 и пустые списки у 202 и 103. Hibernate Statistics фиксирует два SQL на весь результат. |
| `readsCatalogWithSeedsInOneQuery` | Список содержит культуры 101–103 и семена 201–203. У картофеля пустая коллекция. Один SQL. |
| `readsAllVariantsOutsideTransactionInOneQuery` | Для 101 доступны имя Carrot и оба вида семян вне транзакции. Один SQL. |
| `readsSeedWithItsCropInOneQuery` | По 202 репозиторий возвращает Super seeds, множитель 10, запрет покупки и имя урожая Carrot. Один SQL. |
| `projectsSelectedPlantingWithoutLoadingEntities` | Два поиска по 201 и 202 дают обычную посадку и вариант с null, 10 и false. Два SQL суммарно, загрузок сущностей ноль. |
| `findsOnlySeedsForRequestedDropWithTheirCropsInOneQuery` | Выпадение 301 даёт посадки 101/201 и 102/203 за один SQL. Для 302 отдельно проверяется результат 201. |
| `returnsEmptyForUnknownGameIds` | Неизвестный игровой ID 999 даёт пустые Optional при поиске культуры и проекции, пустой список при обратном поиске. |

**Границы измерений.** Hibernate Statistics считает `prepareStatementCount`. Для пакетного поиска ролей измеряется разница счётчика, для чтения сервиса статистика очищается перед операцией. Отдельного замера SQL для пустого списка ролей и для выпадения 302 нет.

## [FarmCropImportTest](../../../src/test/java/org/example/farm/crop/FarmCropImportTest.java)

Контекст Spring с H2 в памяти и Hibernate Statistics. Перед каждым методом очищаются таблицы механики и предметов. Временный CSV задаётся через `farm.crops.file`. Для проверки поставляемой таблицы отдельно читается файл проекта. Сетевых обращений и подмен сервисов нет.

| Метод | Условия и ожидаемый результат |
|---|---|
| `importsExternalCatalogAndReloadsInThreeQueries` | Создаёт Item по ID из внешней таблицы. Все варианты добавляются, 159 совмещает две роли урожая. Повторный импорт без изменений даёт ровно три SQL по `prepareStatementCount`, число семян сохраняется. |
| `initializesOnStartupAndOnlyReloadsExplicitly` | Вызов обработчика старта с предметами 1–6 сохраняет null, altar, 10, false и два выпадения. Повторный старт пропускает изменения. Явная загрузка обновляет параметры и заменяет связь 3 на 6 с сохранением ключа семян. |
| `retriesAfterItemCatalogCommit` | Пустой каталог и затем только предмет 1 оставляют справочник пустым. После коммита 2, 3 и 5 автоматически появляются семена и два выпадения. |
| `rollsBackEarlierInsertsOnManualConflict` | Конфликт с ручными семенами 4 во второй строке отменяет вставки первой. Загрузка первой отдельно сохраняет ручную запись и общее выпадение. Перенос семян 2 к другому урожаю запрещён. |
| `rejectsUnknownItemsDuplicateSeedsAndIncompatibleRoles` | Отклоняются неизвестное выпадение 99, повтор семян и совмещение семян с урожаем либо выпадением в файле и БД. |
| `rejectsMalformedCsv` | Ошибки заголовка, пустой файл с заголовком, короткая строка, неверный флаг, нулевой множитель, повтор и пустой ID выпадения отклоняются. |
| `restrictsBothWritesToAdmins` | MockMvc с фильтрами Security и JWT admin/player. Игрок получает 403 на обоих POST. Для ADMIN проверяются 400 при null вместо флага, 201, конфликт 409, успешная загрузка, 400 для плохого CSV и 503 для отсутствующего файла. |
