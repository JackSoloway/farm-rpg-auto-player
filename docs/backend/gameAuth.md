# gameAuth — связь с Farm RPG

[Исходники](../../src/main/java/org/example/gameAuth) · [API](../api.md) · [Пользователь](user.md) · [Игровой HTTP](gameHttp.md)

`GameAuthController` берёт имя приложения из `Principal`. В `LoginRequest` передаются игровые реквизиты. Эти два имени могут различаться.

## Вход и запись

`GameAuthService.login(LoginRequest, String appUsername) → GameCookie` выполняется в транзакции. Используется собственный Java HttpClient с CookieManager и `BrowserHeaders`. Сначала GET главной страницы, затем POST формы UTF-8 на `worker.php?go=login`. Успех требует HTTP 200 и точного тела `success`. Повторный GET главной страницы даёт HTML авторизованного игрока.

`GameIdentityParser.parse(String)` требует ровно один `#logged_in_userid` и один уникальный ID из ссылок `xfarm.php?id=…`. Оба числа положительные. Повторы одной ссылки допустимы.

`GameSessionRepository.findByGameUsername` ищет строку `game_sessions` по уникальному игровому имени. Вход создаёт её или обновляет cookies и оба ID, затем привязывает к `AppUser`. `GameCookieConverter` преобразует cookies для БД. При общей сессии обновление затрагивает всех связанных пользователей. Контроллер возвращает только статус и игровое имя. `GameAuthExceptionHandler` преобразует `GameAuthFailedException` в 401.

## Получение сессии по имени приложения

Все методы `GameSessionAccess` при наличии сессии вызывают `GameSessionVerifier.valid(GameCookie)`. Он проверяет инвентарь по маркеру лимита. Пустые cookies, 3xx, 401, 403 или отсутствие маркера означают недействительный вход.

| Метод | Результат |
|---|---|
| `status(String)` | `Status(authenticated, gameUsername)`. Наличие обоих игровых ID не требуется |
| `requireCookie(String)` | Проверенный `GameCookie` для каталога или 428 |
| `requireSession(String)` | `GameSession` с `playerId` и `farmId` для задач или 428. Старые записи без ID требуют повторного входа |

Неизвестный пользователь приложения даёт 401, ошибка ввода-вывода — 502, прерывание — 503 с восстановлением флага потока. Ошибка проверки не удаляет запись.

Проверки — `GameAuthServiceTest`, `GameIdentityParserTest`, `GameSessionAccessTest`.
