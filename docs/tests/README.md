# Карта тестов

[Карта проекта](../README.md) · [Тестовые исходники](../../src/test/java/org/example) · [Фикстуры и ручные операции](fixtures.md)

Выбери модуль по изменению. На страницах указаны точные имена методов для поиска и выборочного запуска. Таблицы описывают ожидаемое поведение. Результаты прогонов смотри в `target/surefire-reports` после запуска Maven.

| Область | Автоматические проверки |
|---|---|
| [Вход в Farm RPG](gameAuth.md) | GameAuthServiceTest, GameIdentityParserTest, GameSessionAccessTest |
| [Запросы и таймауты](gameHttp.md) | GameRequestsTest, RealGameHttpClientTest |
| [Каталог, иконки и права](items/README.md) | ItemCatalogSourceTest, ItemPageParserTest, ItemCatalogStoreTest, ItemRefreshServiceTest, ItemControllerTest |
| [Контекст и отмена](worker/task.md) | TaskContextTest |
| [Справочник фермы, импорт, права и запросы JPA](farm/crop.md) | FarmCropTest, FarmCropServiceTest, FarmCropImportTest |
| [Чтение справочника по HTTP](farm/README.md) | FarmControllerTest |
| [Цели и цикл фермы](farm/README.md) | FarmWorkerTest, включая отдельные пометки о пустом и отключённом методах |
| [HTTP-действия фермы](farm/task.md) | FarmHttpTasksTest |
| [Разметка и таймеры грядок](farm/state.md) | GetFarmStateTaskTest |
| [Интерфейс React](frontend.md) | Автотестов пока нет. Приведены сценарии ручной проверки |

## Выбор запуска

Из корня проекта с JDK 22 и Maven запускай `mvn test` для всех классов. Для одной области или отдельного метода в PowerShell используй, например,

```powershell
mvn "-Dtest=FarmCropTest,FarmCropServiceTest" test
mvn "-Dtest=FarmWorkerTest#growAmountIgnoresInitialStockAndRunsSeveralFullCycles" test
```

Параметризованный тест может дать несколько запусков. Цикл с несколькими вариантами внутри обычного метода остаётся одним запуском. Успешный пустой метод ничего не проверяет.

## Где нет самостоятельных проверок

- Регистрация и вход в приложение, валидация DTO, обработчики ошибок, истечение JWT, `/me`, `/admin/hello`, `/hello` и `/kitchen/cookbook` не имеют отдельных тестов маршрутов. `ItemControllerTest` использует настоящую цепочку Security с готовыми токенами.
- `StringParser` и `GameHtmlParser` участвуют в чтении лимита. Преобразования Boolean, Double и BigDecimal, ошибки шаблонов и отдельный `Inventory` требуют собственных примеров.
- Проектируемые операции из [плана фермы](../plans/001-farm.md) следует проверять по мере реализации. Здесь перечислены проверки существующего кода. Список пробелов составлен по исходникам без измерения покрытия строк.
