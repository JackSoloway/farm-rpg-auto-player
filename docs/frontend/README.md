# Фронтенд — приложение React

[Карта](../README.md) · [Клиент авторизации](api/auth.md) · [Компоненты](pages/README.md) · [Серверный API](../api.md)

## Запуск и сборка

В каталоге [frontend](../../frontend) выполни `npm install`, затем `npm run dev`. Страница открывается на [localhost:5173](http://localhost:5173). Параллельно нужен [бэкенд](../backend/README.md). [vite.config.ts](../../frontend/vite.config.ts) проксирует `/auth`, `/gameAuth`, `/farm` и `/api` на `http://localhost:8080`. При добавлении другого префикса проверь прокси и правила доступа Spring.

[package.json](../../frontend/package.json) задаёт React 19, TypeScript 6 и Vite 6. Причина выбора версии Vite описана в [инструкции запуска](../../frontend/README.md). `npm run build` выполняет `tsc -b` и `vite build`. [tsconfig.json](../../frontend/tsconfig.json) разделяет приложение и конфигурацию Vite на проекты `tsconfig.app.json` и `tsconfig.node.json`. `npm run preview` показывает собранную версию. Прокси задан в разделе `server`. Отдельного сценария тестов npm нет.

## Навигация и данные

[Ручные проверки интерфейса](../tests/frontend.md) охватывают экраны, сессии и опрос сервера.

[index.html](../../frontend/index.html) содержит корневой элемент и использует [favicon.svg](../../frontend/public/favicon.svg). [main.tsx](../../frontend/src/main.tsx) подключает [index.css](../../frontend/src/index.css) и монтирует `App` в `StrictMode`. Учитывай повторный запуск эффектов в разработке.

[App.tsx](../../frontend/src/App.tsx) хранит экран в `useState`. Маршрутизатора нет. Первым открывается `login`. `register` показывает регистрацию. `gameAuth` при сохранённой сессии открывает тот же `LoginPage` с игровыми параметрами. Разные ключи React сбрасывают состояние форм. При отсутствии сессии показывается обычный вход. Экран `crops` открывается из профиля при наличии сессии приложения. [CropsPage](pages/README.md#каталог-культур) получает токен и обработчик возврата. При перезагрузке страницы снова открывается профиль.

[session.ts](../../frontend/src/session.ts) хранит `Session {token, username, role}` в `sessionStorage` под ключом `farm-rpg-session`. `loadSession()` возвращает `null` при ошибке чтения, неверной структуре или пустом токене. Срок JWT локально не проверяется. `saveSession(session)` записывает JSON, `clearSession()` удаляет запись. Выход локальный, привязка игры на сервере сохраняется.

[roleLabel.ts](../../frontend/src/roleLabel.ts) принимает имя роли с префиксом `ROLE_` или без него, выводит «Игрок» либо «Администратор», неизвестную роль возвращает как есть. Решение о доступе принимает [сервер](../backend/security.md).
