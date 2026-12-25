# stringParser, gameHtmlParser и utils

[Шаблоны](../../src/main/java/org/example/stringParser) · [Адаптер HTML](../../src/main/java/org/example/gameHtmlParser) · [Утилиты](../../src/main/java/org/example/utils)

`StringParser<T>(Class<T>).tryGetValue(String text, StringTemplate template, String valueRegex) → ParseResult<T>` извлекает первое совпадение. `StringTemplate` требует ровно один маркер `***`. Обе стороны шаблона буквальные, включая пробелы. Регулярное выражение относится только к значению. Парсер добавляет захватывающую группу, поэтому избегай числовых обратных ссылок.

| Вход | Результат |
|---|---|
| Нет совпадения | `found=false`, `converted=false`, `value=null` |
| `String` | Совпавшая строка без преобразования |
| `Boolean` | `true` и `false` без учёта регистра. Иначе найдено, но не преобразовано |
| `Integer`, `Long` | Точки и запятые удаляются как разделители групп |
| `Double`, `BigDecimal` | Одна точка или запятая как десятичный разделитель |

`ParseResult.success()` требует оба флага. Ошибочное числовое значение, знак, пробелы или переполнение при преобразовании дают `NumberParsingException`. Синтаксические ошибки регулярного выражения передаются вызывающему коду.

`GameHtmlParser<T>.tryGetValue(GameHttpResult, StringTemplate, String)` делегирует разбор тела этому парсеру. Статус HTTP проверяет вызывающий код. `GamePageURI` задаёт адреса инвентаря и Everything 2. `Inventory.getInventorySize(GameCookie)` отдельно читает лимит как `int`. В [задачах фермы](farm/task.md) аналогичный лимит читается как `long` через контекст.

Проверяй изменения по потребителям — `GameSessionAccessTest` и `FarmHttpTasksTest`.
