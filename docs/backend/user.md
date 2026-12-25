# user — пользователи и роли приложения

[Исходники](../../src/main/java/org/example/user) · [Регистрация](auth.md) · [Доступ](security.md)

`AppUser` хранится в `users`. Имя уникально, пароль хранится как хеш, единственная роль — как строковое имя `Role.USER` или `Role.ADMIN`. `Role.authority()` добавляет префикс `ROLE_`. [Роли предметов](items/role.md) вычисляются независимо.

`UserRepository.findByUsername(String) → Optional<AppUser>` используется при входе и проверке игровой сессии. `existsByUsername(String)` обслуживает регистрацию и `UserSeeder`. При запуске он создаёт отсутствующие локальные учётные записи администратора и игрока. Пароли заданы в коде. Учитывай это перед публикацией сервера.

`DatabaseUserDetailsService.loadUserByUsername(String)` собирает Spring Security `UserDetails` из записи БД. При проверке доступа используются текущие полномочия пользователя.

Связь `AppUser.gameSession` допускает отсутствие сессии и несколько пользователей на одну [GameSession](gameAuth.md). Сейчас `@ManyToOne` использует стандартную eager-загрузку. При переводе на LAZY предусмотрите явную загрузку для `GameSessionAccess` и проверьте доступ после выхода из репозитория при отключённом Open Session in View.
