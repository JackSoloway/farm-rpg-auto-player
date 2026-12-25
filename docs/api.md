# HTTP API приложения

[Карта](README.md) · [Правила доступа](backend/security.md) · [Клиент React](frontend/api/auth.md)

Пути относительно Spring. В разработке Vite проксирует `/auth`, `/gameAuth`, `/farm` и `/api`. Для остальных путей обращайся к Spring напрямую. Клиент передаёт `Authorization: Bearer <token>` на защищённых маршрутах. Ни один ответ игрового входа не содержит cookies.

## Учётные записи

Все три POST принимают JSON `{username, password}` с непустыми строками. Имена полей чувствительны к регистру.

| Запрос | Доступ | Успешный ответ |
|---|---|---|
| POST `/auth/register` | Открытый | 201 `{username, role}`, роль `USER`. Имя 3–32, пароль 8–72 символа |
| POST `/auth/login` | Открытый | 200 `{token, username, Role}`, например `ROLE_ADMIN` в поле `Role` |
| POST `/gameAuth/login` | Пользователь приложения | 200 `{authenticated: true, gameUsername}` |
| GET `/gameAuth/status` | Пользователь приложения | 200 `{authenticated, gameUsername}`, при отсутствии действующей сессии `false` и `null`. Кэширование запрещено |

[Авторизация приложения](backend/auth.md) и [игровой вход](backend/gameAuth.md) используют `{status, error}` для ошибок валидации (400), отказа во входе (401) и занятого имени (409). У ошибок фильтров и `ResponseStatusException` формат может отличаться.

## Каталог

| Запрос | Доступ | Успешный ответ |
|---|---|---|
| GET `/api/items/refresh/status` | ADMIN и игровая сессия | 200 `{status, delay}`, `LOCKED` на 2 с до следующей проверки или `UNLOCKED` на 10 с, `no-store` |
| POST `/api/items/refresh` | ADMIN и игровая сессия | 200 `{found, added, updated}` после записи предметов. Загрузка иконок продолжается в фоне |
| GET `/api/items/{itemId}/icon` | Пользователь приложения | 200 файл по игровому ID, тип по имени файла, кэш на час |

Нет предмета или файла — 404. Параллельное обновление — 409. Отсутствие подтверждённого входа в игру при проверке кнопки или запуске — 428. Ошибки связи с игрой могут дать 502, прерывание — 503. [Подробности обновления](backend/items/README.md).

## Справочник фермы

### Чтение

`GET /farm/crops` доступен любому вошедшему пользователю приложения без игровой сессии. [FarmController](../src/main/java/org/example/farm/FarmController.java) возвращает 200 и массив культур. Без авторизации — 401. Пустой справочник, отсутствие семян и отсутствие выпадений представлены пустыми массивами на соответствующем уровне.

Пример одной культуры на условных данных

```json
[
  {
    "cropItemId": 20, "name": "Cotton", "imageUrl": "/api/items/20/icon",
    "seeds": [
      {
        "seedItemId": 32, "name": "Basic", "imageUrl": "/api/items/32/icon",
        "cropMultiplier": 1, "purchasableSeed": true,
        "extraDrops": [{"itemId": 41, "name": "Fluff", "imageUrl": "/api/items/41/icon"}]
      },
      {
        "seedItemId": 30, "name": "Alpha mega", "imageUrl": "/api/items/30/icon",
        "cropMultiplier": 10, "purchasableSeed": false, "extraDrops": []
      }
    ]
  }
]
```

Все ID игровые. Вариант посадки выбирается по `seedItemId`. Культуры отсортированы по названию, семена — по возрастанию множителя, затем по названию. Регистр не учитывается, при совпадении используется игровой ID. Выпадения отсортированы по ID. Для `imageUrl` требуется авторизация приложения. Если файл ещё не загружен, запрос иконки возвращает 404.

### Запись

Оба маршрута [FarmCropAdminController](../src/main/java/org/example/farm/crop/FarmCropAdminController.java) требуют ADMIN. Достаточно Bearer-токена приложения. Игровая сессия не нужна.

- `POST /farm/crops` добавляет один вариант посадки и возвращает 201. Пример тела JSON ниже.
- `POST /farm/crops/reload` без тела перечитывает [внешний файл](backend/farm/crop.md) и возвращает 200.

```json
{"cropItemId":19,"seedItemId":20,"cropMultiplier":1,"purchasableSeed":true,
 "plantingId":null,"extraDropItemIds":[159,147],"sacrificingId":null}
```

Первые четыре поля обязательны. ID предметов игровые, множитель и ID положительные. Необязательные строковые идентификаторы допускают до 255 символов без `|`. Пустые значения становятся `null`. Без списка выпадений используется пустой список. В примере показана строка из исходного файла, после импорта повторное добавление даст 409.

Ответ `{found, added, updated}` считает варианты посадки. Некорректные данные и неизвестные предметы дают 400, недостаточные права — 403, конфликт семян, ролей или ручной записи — 409, недоступный файл — 503. Ошибка отменяет всю операцию.

## Остальные маршруты

| Запрос | Контроллер | Доступ и результат |
|---|---|---|
| GET `/hello` | [HelloController](../src/main/java/org/example/hello/HelloController.java) | Открытое текстовое приветствие |
| GET `/me` | [MeController](../src/main/java/org/example/me/MeController.java) | Имя и полномочия вошедшего пользователя текстом |
| GET `/admin/hello` | [AdminController](../src/main/java/org/example/admin/AdminController.java) | Приветствие администратора с его именем, только ADMIN |
| GET `/kitchen/cookbook` | [KitchenController](../src/main/java/org/example/kitchen/KitchenController.java) | Для вошедших пользователей, заглушка с пустой строкой |
