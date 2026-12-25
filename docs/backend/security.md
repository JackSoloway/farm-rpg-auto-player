# security — проверка доступа

[Исходники](../../src/main/java/org/example/security) · [Матрица маршрутов](../api.md) · [Пользователи](user.md)

`SecurityConfig.securityFilterChain` задаёт stateless-режим, HTTP Basic и `JwtAuthFilter` перед `UsernamePasswordAuthenticationFilter`. Отдельная регистрация JWT-фильтра в контейнере отключена. Пароли кодирует BCrypt. Помимо маршрутов API, `/error` открыт, `/h2-console/**` доступен ADMIN, фреймы разрешены с того же источника.

1. `JwtService.createToken(UserDetails)` выдаёт подписанный токен. Настройки — `app.jwt.secret` и `app.jwt.expiration-ms` (по умолчанию час).
2. Для Bearer-запроса фильтр извлекает имя через `extractUsername(String)`. При пустом контексте загружает пользователя из БД. `isValid(String, UserDetails)` проверяет соответствие имени и срок действия после разбора подписанного токена.
3. При успехе фильтр устанавливает аутентификацию с правами из БД. При `JwtException` или `IllegalArgumentException` очищает контекст и продолжает цепочку.

CSRF включён с исключениями для `/h2-console/**`, `/auth/**`, POST `/gameAuth/login` и POST с заголовком Bearer для `/api/items/refresh`, `/farm/crops` и `/farm/crops/reload`. Для нового изменяющего маршрута отдельно проверь правила доступа и CSRF. Примеры проверок ролей и запросов каталога — `ItemControllerTest` и `FarmCropImportTest`.
