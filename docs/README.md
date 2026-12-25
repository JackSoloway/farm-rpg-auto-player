# Farm RPG Auto Player

Выбери строку по задаче. Страницы описывают текущую реализацию. В [плане 001](plans/001-farm.md) отдельно отмечены будущие возможности фермы.

| Задача | Где читать |
|---|---|
| Сценарии, фикстуры и пробелы покрытия | [Карта тестов](tests/README.md) |
| Запуск, настройки, БД, тесты | [Бэкенд](backend/README.md) · [Фронтенд](frontend/README.md) |
| Пути HTTP, права, поля JSON, коды ошибок | [API приложения](api.md) |
| Регистрация, вход, пользователи и JWT | [auth](backend/auth.md) · [user](backend/user.md) · [security](backend/security.md) |
| Вход в Farm RPG, cookies, ID игрока и фермы | [gameAuth](backend/gameAuth.md) |
| Запросы к игре и тестовый клиент | [gameHttp](backend/gameHttp.md) |
| Шаблоны, числа, HTML и адреса страниц | [stringParser, gameHtmlParser, utils](backend/stringParser.md) |
| Импорт Everything 2 и иконки | [items](backend/items/README.md) |
| Роли и связи предметов | [items.role](backend/items/role.md) · [Модель данных](architecture/items.md) |
| Справочник посадок, запросы JPA и CSV | [farm.crop](backend/farm/crop.md) |
| Цели, выбор семян и цикл фермы | [farm](backend/farm/README.md) · [farm.task и ускорение](backend/farm/task.md) |
| Запуск, отмена, ожидание и ошибки | [worker](backend/worker/README.md) · [worker.task](backend/worker/task.md) |
| Навигация, хранение сессии и сборка | [frontend/src](frontend/README.md) |
| Клиент авторизации | [api/auth](frontend/api/auth.md) |
| Культуры, семена и иконки | [api/crops](frontend/api/crops.md) · [CropsPage](frontend/pages/README.md#каталог-культур) |
| Формы, игровая сессия и кнопка обновления | [pages](frontend/pages/README.md) |

## Как связаны части

React обращается к Spring MVC. Учётная запись приложения даёт доступ к серверу. Отдельный вход в игру привязывает к ней серверную игровую сессию. Администратор с проверенной сессией может обновить общий каталог предметов.

Справочник культур ссылается на предметы каталога. Из выбранных семян можно получить параметры посадки для синхронного воркера. Администратор может добавлять посадки и перезагружать CSV через [API](api.md). В профиле доступен каталог культур с поиском и вариантами семян. Создание заданий и очередь остаются в плане.
