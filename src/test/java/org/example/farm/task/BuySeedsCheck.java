package org.example.farm.task;

import org.example.farm.CropDefinition;
import org.example.gameHttp.GameCookie;
import org.example.gameHttp.RealGameHttpClient;
import org.example.worker.task.TaskContext;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Properties;

/** Manual check: sends one real request to buy one seed. */
public class BuySeedsCheck {
    public static void main(String[] args) throws Exception {
        var settings = new Properties();
        var settingsPath = Path.of("buy-seeds-check.local.properties");

        if (Files.exists(settingsPath)) {
            try (var reader = Files.newBufferedReader(settingsPath)) {
                settings.load(reader);
            }
        }

        String rawCookie = System.getenv().getOrDefault("GAME_COOKIE", settings.getProperty("GAME_COOKIE"));

        if (rawCookie == null || rawCookie.isBlank()) {
            throw new IllegalArgumentException("Set GAME_COOKIE in the run configuration or " + settingsPath);
        }

        long seedItemId = Long.parseLong(System.getenv().getOrDefault("SEED_ITEM_ID",
                settings.getProperty("SEED_ITEM_ID")));
        var timeout = Duration.ofSeconds(20);
        var client = new RealGameHttpClient(timeout);
        var context = new TaskContext(client, new GameCookie(rawCookie), Duration.ZERO, timeout);
        // Only seedItemId is used by buildRequest; other crop fields are placeholders.
        var crop = new CropDefinition(1, seedItemId, "unused");
        var request = new BuySeedsTask(crop, 1).buildRequest(context);
        var response = client.send(request);

        System.out.println("HTTP " + response.statusCode());
        System.out.println(response.body());
    }
}
