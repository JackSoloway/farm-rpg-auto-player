/**
 * Одноразовый синхронный воркер фермы. Очередей, собственных потоков и автоматического запуска нет.
 *
 * <p>Подключение с игровой сессией, загруженной из БД для пользователя приложения:
 * <pre>{@code
 * var client = new RealGameHttpClient();
 * var session = sessions.requireSession(appUsername);
 * var context = new TaskContext(client, session, Duration.ofSeconds(1), Duration.ofSeconds(2));
 * var settings = new FarmSettings(Duration.ofSeconds(10));
 * var crop = new CropDefinition(cropItemId, seedItemId, plantingId);
 * var worker = new FarmWorker(crop, new FarmGoal.GrowAmount(200), context, settings);
 * var result = worker.run(); // Выполняется в вызывающем потоке.
 * long collected = worker.collected();
 * }</pre>
 *
 * <p>Для каждого воркера создаётся отдельный TaskContext с cookie и farmId из одной GameSession;
 * воркер не делает скрытых запросов проверки сессии. requestDelay задаётся в TaskContext,
 * интервал ожидания занятых грядок — в FarmSettings. Обе задержки соблюдаются последовательно,
 * без параллельных HTTP-запросов. Для тестов можно подставить GameHttpClient и WaitSupport.
 *
 * <p>Каждая HTTP-таска содержит собственные URL, параметры, заголовки и правила разбора.
 * Запросы фермы используют context.farmId(), а не ID игрока или первичный ключ записи сессии.
 * Старые сессии без ID требуют повторного входа. Конструктор TaskContext с одним cookie остаётся
 * доступным для операций без ID фермы; запросы фермы в таком контексте возвращают NOT_CONFIGURED.
 * context.requestBuilder(uri) добавляет cookie и таймаут; таска выбирает метод, заголовки и тело.
 * Параметры формы следует URL-кодировать и указывать соответствующий Content-Type.
 * Парсер должен отличать подтверждённый отказ игры (TaskFailureException с GAME_REJECTED)
 * от непонятного ответа (INVALID_RESPONSE). HTTP 200 сам по себе не подтверждает действие.
 *
 * <p>Воркер засаживает полностью свободную ферму, считая один расходуемый предмет семян на грядку.
 * Все посадки, существовавшие до его цикла, считаются внешними: воркер ждёт их удаления,
 * даже если это та же культура. После освобождения повторно читает цель и запас семян.
 * Собственная посадка всегда проходит ожидание гарантированного времени и сбор до проверки цели.
 * Созревание собственного урожая не опрашивается. Полный инвентарь завершает любую цель успешно.
 *
 * <p>HarvestResult.collected — подтверждённое количество зачисленного урожая, без потерь при
 * переполнении. Сам HarvestResult подтверждает освобождение грядок. Нулевой сбор при недостигнутой
 * цели завершает воркер ошибкой, чтобы не покупать семена бесконечно без прогресса.
 *
 * <p>Отмена и ошибка останавливают дальнейшие действия; посадки и покупки не откатываются.
 * Прерывание/таймаут изменяющего запроса могут означать ACTION_RESULT_UNKNOWN. Повторных
 * запросов и автоматического восстановления нет. При отмене во время роста грядки могут
 * остаться занятыми; гарантия последующего сбора относится к штатному выполнению.
 *
 * <p>Пример проверки настоящей таски без сети:
 * <pre>{@code
 * var response = new GameHttpResult(200,
 *         "you cannot have more than <strong>1000</strong> of any");
 * var client = new StubGameHttpClient(response);
 * var context = new TaskContext(client, cookie, Duration.ZERO, Duration.ofSeconds(2));
 * var result = new GetInventoryLimitTask().execute(context);
 * // result содержит Success(1000); client.requests() содержит сформированный запрос.
 * }</pre>
 *
 * <p>GameHttpClient принимает стандартный java.net.http.HttpRequest. StubGameHttpClient
 * возвращает переданный результат при каждом вызове; реальный клиент выполняет запрос.
 * Для последовательности ответов или сетевых ошибок в тесте можно передать собственную
 * реализацию GameHttpClient (включая лямбду). Новая операция требует только новой таски;
 * добавлять методы в HTTP-клиент или общий реестр игровых операций не требуется.
 */
package org.example.farm;
