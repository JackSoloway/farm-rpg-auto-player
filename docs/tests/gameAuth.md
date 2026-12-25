# Игровая авторизация и сессии

[Карта тестов](README.md) · [Контракт gameAuth](../backend/gameAuth.md)

`LoginServer` работает на loopback со случайным портом. В тесте сервиса репозитории подменены Mockito. Парсер получает HTML напрямую. Проверки `GameSessionAccess` используют настоящие репозитории H2 и подменённый `GameSessionVerifier`.

## [GameAuthServiceTest](../../src/test/java/org/example/gameAuth/GameAuthServiceTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `loadsAuthenticatedHomeAndSavesIdsWithLatestCookies` | GET главной, POST входа и повторный GET передают последовательно полученные cookies. Сохраняются последние cookies, ID и связь с пользователем приложения. |
| `reloginUpgradesExistingSession` | Повторный вход обновляет прежний объект сессии, ID становятся 555 и 777, cookies обновляются. |
| `missingIdentityDoesNotOverwriteStoredSession` | После успешного входа в HTML нет идентификаторов. Ожидается 502, старые cookies и оба ID остаются, сохранения нет. |
| `failedHomeStatusDoesNotSaveEvenWithValidHtml` | Неуспешный HTTP-статус главной страницы даже с подходящей разметкой даёт 502 без сохранения. |
| `rejectedLoginDoesNotLoadHomeOrSaveSession` | Отказ при POST даёт `GameAuthFailedException`. Последнего GET и записи сессии нет. |

## [GameIdentityParserTest](../../src/test/java/org/example/gameAuth/GameIdentityParserTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `distinguishesPlayerAndFarmIdsAndAcceptsRepeatedFarmLink` | Повтор одной ссылки фермы допустим. ID игрока и фермы извлекаются из разных элементов. |
| `extractsDifferentAccountsWithoutHardcodedValues` | HTML другого аккаунта со значениями 555 и 777 даёт соответствующую пару. |
| `rejectsMissingMalformedAndConflictingIdentities` | Отсутствующие или дублированные элементы игрока, разные фермы, ноль, знак, дробь, текст и переполнение ID дают `IllegalArgumentException`. |

## [GameSessionAccessTest](../../src/test/java/org/example/gameAuth/GameSessionAccessTest.java)

| Метод | Условия и ожидаемый результат |
|---|---|
| `loadsOnlyLinkedCookieAndRequiresSuccessfulLiveVerification` | Привязка к admin с ID 555 и 777 даёт подтверждённый статус и запрос посадки с ID 777 и теми же cookies. Для player без связи и при отказе верификатора доступ ограничен (428). IOException даёт 502 с сохранением cookies. |
| `legacySessionCanBeUpgradedWithoutReplacingDatabaseRecord` | Старая запись без ID допускает `requireCookie`, но `requireSession` даёт 428. Запись ID 888 и 999 сохраняет первичный ключ и открывает доступ. |

**Пробелы.** Нет отдельной проверки реального `GameSessionVerifier` на ответах инвентаря, обработки прерывания при проверке сессии и HTTP-контрактов `GameAuthController`.
