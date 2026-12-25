# Бэкенд

[Карта](../README.md) · [Исходники org.example](../../src/main/java/org/example) · [Тесты](../../src/test/java/org/example)

[App.main](../../src/main/java/org/example/App.java) запускает Spring Boot 4.1.1. [pom.xml](../../pom.xml) задаёт Java 22, Web MVC, Security, Validation, JPA, H2, JJWT и jsoup. Из корня с JDK 22 и Maven запускай `mvn spring-boot:run`. Интерфейс [запускается отдельно](../frontend/README.md) и ожидает сервер на порту 8080.

## Данные и конфигурация

- [application.properties](../../src/main/resources/application.properties) задаёт файловую H2 `jdbc:h2:file:./data/farm-rpg`. Относительные пути зависят от рабочей папки процесса. Сохраняй вместе БД и каталог `app.items.image-directory`. В БД есть игровые cookies.
- Для первого заполнения и перезагрузки нужен внешний [data/farm/crops.csv](../../data/farm/crops.csv). При запуске JAR из другой папки передай `--farm.crops.file=путь`. См. [порядок импорта](farm/crop.md).
- Hibernate обновляет схему (`ddl-auto=update`). После него Spring при каждом старте запускает [снятие NOT NULL](../../src/main/resources/farm/nullable-planting-id.sql) и [создание представления ролей](../../src/main/resources/item-roles.sql). При изменении таблиц проверь оба скрипта и повторный старт.
- `open-in-view=false`. Нужные связи загружай в репозитории до выхода из транзакции. См. [пример графов](farm/crop.md).
- [Настройки доступа](security.md) и [параметры игрового HTTP](gameHttp.md) относятся к разным соединениям. Значения секретов и cookies в документацию не включай.

## Проверки

[Карта тестов](../tests/README.md) связывает методы JUnit с входными данными, ожидаемыми результатами и ограничениями проверок.

`mvn test` запускает тесты Maven. Для выборочной проверки используй, например, `mvn "-Dtest=FarmCropTest,FarmCropServiceTest" test`. Названия наборов указаны на страницах модулей.

Для JPA используй H2 в памяти, для игровых действий — подмену клиента. [TestGameIds](../../src/test/java/org/example/TestGameIds.java) содержит тестовые ID. [BuySeedsCheck](../../src/test/java/org/example/farm/task/BuySeedsCheck.java) — отдельная ручная проверка покупки. Отключённый `FarmWorkerTest.realGameSeedsFarming` работает с реальным аккаунтом. Не включай эти операции в обычный прогон.

Небольшие пакеты `hello`, `me`, `admin` и `kitchen` состоят из контроллеров. Их поведение полностью описано в [таблице API](../api.md).
