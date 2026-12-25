# items.role — поиск ролей

[Исходники](../../../src/main/java/org/example/items/role) · [Схема, коды и добавление роли](../../architecture/items.md) · [Справочник фермы](../farm/crop.md)

`ItemRoleService` работает в транзакции чтения. `ItemRoleRepository` сопоставляет строки SQL-представления с предметами. Код роли должен точно совпадать с именем константы `ItemRole` для `valueOf`.

| Метод сервиса | Что получит вызывающий код |
|---|---|
| `getRoles(Item)` или `getRoles(long)` | `Set<ItemRole>` по игровому ID |
| `hasRole(Item, ItemRole)` | Проверку принадлежности множеству |
| `getItemsByRole(ItemRole)` | `List<Item>` через `findItemsByRole` |
| `getRoles(Collection<Long>)` | `Map<Long, Set<ItemRole>>` со всеми различными переданными ID. Один вызов `findRoles` для непустого входа |

Для отличия неизвестного ID от предмета без ролей проверь каталог. Для списка используй пакетную перегрузку. `FarmCropTest` проверяет роли, общие выпадения и количество SQL-запросов.
