package org.example.items;

import org.example.gameHttp.*;
import org.example.utils.GamePageURI;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.time.Duration;

@Component
public class ItemCatalogSource {
    private final GameHttpClient client;
    private final Duration timeout;

    public ItemCatalogSource(
            GameHttpClient client,
            @Qualifier("gameRequestTimeout") Duration timeout) {
        this.client = client;
        this.timeout = timeout;
    }

    public String load(GameCookie cookie) throws IOException, InterruptedException {
        var request = GameRequests.builder(GamePageURI.ITEMS_WIKI_URI, cookie, timeout).GET().build();
        var response = client.send(request);
        return bodyForParsing(response);
    }

    static String bodyForParsing(GameHttpResult response) throws IOException {
        if (response.statusCode() == HttpStatus.UNAUTHORIZED.value() || response.statusCode() == HttpStatus.FORBIDDEN.value()) {
            throw new ResponseStatusException(
                    HttpStatus.PRECONDITION_REQUIRED, "Game session is no longer valid; log in again");
        }

        // This wiki endpoint can include the complete item list in a 302 response.
        // Preserve that body instead of following Location; ItemPageParser validates it before any DB writes.
        if (!response.success() && response.statusCode() != HttpStatus.FOUND.value()) {
            throw new IOException("Wiki returned HTTP " + response.statusCode());
        }

        return response.body();
    }
}
