package org.example.gameAuth;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.example.TestGameIds.FARM_ID;
import static org.example.TestGameIds.PLAYER_ID;
import static org.junit.jupiter.api.Assertions.*;

class GameIdentityParserTest {
    @Test
    void distinguishesPlayerAndFarmIdsAndAcceptsRepeatedFarmLink() {
        var identity = GameIdentityParser.parse("""
                <a href="xfarm.php?id=%1$d"><span class="xready" data-id="%1$d"></span>My Farm</a>
                <a href="xfarm.php?id=%1$d"><span class="ready" data-id="%1$d">2 READY!</span></a>
                <div id="logged_in_userid" style="display:none">%2$d</div>
                <a href="profile.php?id=999">Another player</a>
                """.formatted(FARM_ID, PLAYER_ID));

        assertEquals(PLAYER_ID, identity.playerId());
        assertEquals(FARM_ID, identity.farmId());
    }

    @Test
    void extractsDifferentAccountsWithoutHardcodedValues() {
        var identity = GameIdentityParser.parse("""
                <div id='logged_in_userid'> 555 </div><a href='xfarm.php?id=777'>My Farm</a>
                """);

        assertEquals(new GameIdentityParser.Identity(555, 777), identity);
    }

    @Test
    void rejectsMissingMalformedAndConflictingIdentities() {
        for (String body : List.of("", "<html>Login</html>",
                "<a href='xfarm.php?id=777'>My Farm</a>",
                "<div id='logged_in_userid'>555</div>",
                "<div id='logged_in_userid'>555</div><div id='logged_in_userid'>555</div><a href='xfarm.php?id=777'></a>",
                "<div id='logged_in_userid'>555</div><a href='xfarm.php?id=777'></a><a href='xfarm.php?id=888'></a>")) {
            assertThrows(IllegalArgumentException.class, () -> GameIdentityParser.parse(body));
        }

        for (String id : List.of("", "0", "-1", "abc", "1.5", "9223372036854775808")) {
            assertThrows(IllegalArgumentException.class, () -> GameIdentityParser.parse(
                    "<div id='logged_in_userid'>" + id + "</div><a href='xfarm.php?id=777'></a>"));
            assertThrows(IllegalArgumentException.class, () -> GameIdentityParser.parse(
                    "<div id='logged_in_userid'>555</div><a href='xfarm.php?id=" + id + "'></a>"));
        }
    }
}
