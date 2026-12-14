package org.example.gameAuth;

import org.jsoup.Jsoup;

import java.util.HashSet;
import java.util.regex.Pattern;

final class GameIdentityParser {
    private static final Pattern FARM_LINK = Pattern.compile("xfarm\\.php\\?id=([0-9]+)");

    private GameIdentityParser() {
    }

    static Identity parse(String html) {
        var document = Jsoup.parse(html);
        var playerIds = document.select("#logged_in_userid");

        if (playerIds.size() != 1) {
            throw new IllegalArgumentException("Missing or ambiguous logged-in player ID");
        }

        long playerId = positiveId(playerIds.first().text());
        var farmIds = new HashSet<Long>();

        for (var link : document.select("a[href^='xfarm.php?id=']")) {
            var matcher = FARM_LINK.matcher(link.attr("href"));

            if (!matcher.matches()) {
                throw new IllegalArgumentException("Invalid farm link");
            }

            farmIds.add(positiveId(matcher.group(1)));
        }

        if (farmIds.size() != 1) {
            throw new IllegalArgumentException("Missing or ambiguous farm ID");
        }

        return new Identity(playerId, farmIds.iterator().next());
    }

    private static long positiveId(String value) {
        if (!value.matches("[0-9]+")) {
            throw new IllegalArgumentException("Invalid game ID");
        }

        long id = Long.parseLong(value);

        if (id <= 0) {
            throw new IllegalArgumentException("Invalid game ID");
        }

        return id;
    }

    record Identity(long playerId, long farmId) {
    }
}
