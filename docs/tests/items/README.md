# Каталог предметов

[Карта тестов](../README.md) · [Сервис каталога](../../backend/items/README.md) · [Роли предметов](../farm/crop.md)

## [ItemCatalogSourceTest](../../../src/test/java/org/example/items/ItemCatalogSourceTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `preservesAndParsesCatalogIn302Body` | Тело HTTP 302 с каталогом сохраняется без изменений. Парсер извлекает предмет 123. |
| `redirectWithoutItemsDoesNotPassCatalogValidation` | Пустое тело или форма входа при 302 проходят через источник, затем парсер выбрасывает `IllegalArgumentException`. |
| `otherHttpErrorsAreNotAcceptedEvenWithItemsInBody` | При валидном HTML статусы 301, 304, 404, 429 и 500 дают IOException, а 401 и 403 преобразуются в 428. |

## [ItemPageParserTest](../../../src/test/java/org/example/items/ItemPageParserTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `parsesAttributeVariantsEntitiesAndDuplicates` | Варианты атрибутов, HTML-сущности и повтор записи дают один предмет 123 с именем Black & White и абсолютным адресом blackcloak.png. |
| `rejectsEmptyLoginPageAndPageWithoutValidItems` | Страница входа и HTML без валидных позиций дают `IllegalArgumentException`. |
| `acceptsImageOutsideItemsDirectory` | Для предмета 871 принимается путь `/img/ghost.png` вне подкаталога items. |
| `skipsInvalidEntriesAndConflictingDuplicatesWithoutLosingValidItems` | Смешанные строки и конфликтующие дубли оставляют ID 871 и 123 в исходном порядке. Для 871 сохраняется первое имя. Проверяются семь записей журнала и поля причины ошибки. |

## [ItemCatalogStoreTest](../../../src/test/java/org/example/items/ItemCatalogStoreTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `repeatImportKeepsPrimaryKeyAndImageAndUpdatesName` | В H2 импортируется предмет 123, сохраняется иконка 123.png, затем меняется имя. Первый импорт добавляет одну строку, второй обновляет одну без добавления. Сохраняются первичный ключ и путь. |

Для проверки очереди используется настоящий парсер и фоновый поток. Источник, хранилища и репозиторий подменены Mockito. `CountDownLatch` удерживает первую загрузку, порядок вызовов проверяется через Mockito.

## [ItemRefreshServiceTest](../../../src/test/java/org/example/items/ItemRefreshServiceTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `restartWaitsForCurrentFileAndCommitsItBeforeReloading` | Во время загрузки первой иконки состояние UNLOCKED с задержкой 10 с. Перезапуск ждёт в LOCKED с задержкой 2 с. Ещё один запуск отклоняется. Первый путь сохраняется до повторного чтения каталога, обе иконки скачиваются по одному разу. |
| `imageFailureDoesNotPreventFollowingImagesFromBeingSaved` | Первая загрузка завершается IOException. Для неё путь не сохраняется, для второй сохраняется 2.png. Кнопка разблокирована. |
| `sourceFailureUnlocksButtonAndDoesNotChangeDatabase` | Источник бросает IOException. Сервис сообщает об ошибке, снимает блокировку и не обращается к хранилищу каталога. |

MockMvc использует реальную цепочку Spring Security, JWT для пользователей из H2 и подменённые `GameSessionAccess` и `ItemRefreshService`.

## [ItemControllerTest](../../../src/test/java/org/example/items/ItemControllerTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `adminCanReadStateAndRefreshWithBearerButPlayerCannot` | Администратор получает LOCKED с задержкой 2 и успешное обновление с found=10. Игрок получает 403 на оба запроса. Сервис обновления вызван ровно один раз с ожидаемыми cookies. |
| `missingGameSessionPreventsRefreshEvenForAdmin` | Для администратора без сессии игры POST даёт 428. Обращений к сервису обновления нет. |

**Пробелы.** Нет прямых тестов файлового `ItemImageStorage`, выдачи иконки через GET, восстановления после ошибки записи файла и проверки 428 на GET статуса. Подмена сохранения в тесте очереди проверяет порядок вызовов, но не фактическую фиксацию транзакции.
