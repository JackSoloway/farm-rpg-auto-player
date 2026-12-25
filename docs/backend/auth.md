# auth — учётная запись приложения

[Исходники](../../src/main/java/org/example/auth) · [API](../api.md) · [Формы React](../frontend/pages/README.md)

`AuthController` принимает JSON и запускает Bean Validation до вызова сервисов. `LoginRequest` также используется [игровым входом](gameAuth.md). Изменения ограничений этой модели затрагивают оба входа.

- `RegistrationService.register(RegisterRequest) → AppUser` в транзакции проверяет `UserRepository.existsByUsername`, кодирует пароль через `PasswordEncoder` и сохраняет пользователя с ролью `USER`. Контроллер возвращает `RegisterResponse`. Автоматического входа после регистрации нет.
- `AuthService.login(LoginRequest) → TokenResponse` передаёт имя и пароль в `AuthenticationManager`, ожидает `UserDetails` и вызывает [JwtService](security.md). Берёт первое полномочие или `ROLE_USER`. У регистрации поле `role`, у входа компонент записи называется `Role`. [Клиент](../frontend/api/auth.md) принимает оба варианта.
- `AuthExceptionHandler` преобразует `UsernameAlreadyTakenException`, ошибки полей и `BadCredentialsException` в ответы из таблицы API. Обработчик валидации действует и за пределами контроллера.

При изменениях проверь создание, занятое имя, граничные длины, неверный пароль и чтение выданного токена через `/me`.
