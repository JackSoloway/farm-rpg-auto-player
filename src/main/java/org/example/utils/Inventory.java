package org.example.utils;

import org.example.gameHtmlParser.GameHtmlParser;
import org.example.gameHttp.GameHttpClient;
import org.example.gameHttp.GameRequests;
import org.example.gameHttp.GameCookie;
import org.example.stringParser.StringTemplate;

import java.io.IOException;
import java.time.Duration;

public class Inventory {
    private static final String inventorySizeTemplate = "you cannot have more than <strong>***</strong> of any";

    private final GameHttpClient client;
    private final Duration timeout;

    public Inventory(GameHttpClient client, Duration timeout) {
        this.client = client;
        this.timeout = timeout;
    }

    public int getInventorySize(GameCookie gameCookie) throws IOException, InterruptedException {
        var request = GameRequests.builder(GamePageURI.INVENTORY_URI, gameCookie, timeout).GET().build();
        var response = client.send(request);

        if (!response.success()) {
            throw new IOException("Failed to retrieve inventory: HTTP " + response.statusCode());
        }

        var htmlParser = new GameHtmlParser<>(Integer.class);
        var parseResult = htmlParser.tryGetValue(response, new StringTemplate(inventorySizeTemplate), "(?s:.*?)");

        if (!parseResult.found()) {
            throw new IllegalStateException("Inventory size was not found in the server response");
        }

        return parseResult.value();
    }
}
