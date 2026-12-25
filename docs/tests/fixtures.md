# Фикстуры и границы тестов

[Карта тестов](README.md) · [Конфигурация проекта](../backend/README.md)

| Средство | Что подменяет или подготавливает |
|---|---|
| [TestGameIds](../../src/test/java/org/example/TestGameIds.java) | Читает `FARM_ID` и `PLAYER_ID` из локального `buy-seeds-check.local.properties` относительно рабочего каталога. При отсутствии файла использует 20001 и 10001 соответственно. Для офлайн-проверок аккаунт не нужен |
| [ripe-farm.html](../../src/test/resources/farm/ripe-farm.html) | Страница созревшей фермы. `GetFarmStateTaskTest` подставляет ID в маркер `${FARM_ID}`, ответ таймеров задаёт отдельно |
| [StubGameHttpClient](../../src/main/java/org/example/gameHttp/StubGameHttpClient.java) | Фиксированный ответ и журнал запросов без сети. Для последовательности HTML и статуса используется `FarmClient`, для ошибок ввода-вывода — реализации клиента в тесте |
| `FakeContext`, `FakeGame` и `FakeTime` | В [цикле фермы](farm/README.md) заменяют игровые операции, запасы и течение времени. В [контексте](worker/task.md) тестовое время позволяет проверить интервалы без реального сна |
| Локальный HTTP-сервер | [Игровой вход](gameAuth.md) проверяет обмен cookies, [транспорт](gameHttp.md) — неполное тело, таймаут и прерывание. Нужны локальные сокеты |
| [Mockito MockMaker](../../src/test/resources/mockito-extensions/org.mockito.plugins.MockMaker) | Используется `mock-maker-subclass`. В тестах каталога подменяются внешние зависимости, в проверке доступа к сессии — верификатор |
| Spring Boot и H2 в памяти | Отдельные БД для `GameSessionAccessTest`, `ItemControllerTest`, `ItemCatalogStoreTest`, `FarmCropTest` и `FarmCropServiceTest`. SQL измеряется в [двух классах фермы](farm/crop.md) |

## Что исключить из обычного прогона

- [BuySeedsCheck.main](../../src/test/java/org/example/farm/task/BuySeedsCheck.java) — самостоятельная программа. Читает `GAME_COOKIE` и `SEED_ITEM_ID` из окружения или локальных настроек, отправляет реальную покупку одной единицы и печатает ответ. Это действие расходует игровые ресурсы.
- [FarmWorkerTest](../../src/test/java/org/example/farm/FarmWorkerTest.java) содержит отключённый `realGameSeedsFarming` для реального аккаунта. Оставляй его отключённым. `realGameSeedsBuying` пуст и не заменяет программу покупки.

Локальный файл настроек исключён из Git. Не переносить значения cookies в тестовые данные, документацию или отчёты.
