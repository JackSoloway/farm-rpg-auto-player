package org.example.gameAuth;

import org.example.gameHttp.GameCookie;
import org.example.gameHttp.GameHttpResult;
import org.example.gameHttp.StubGameHttpClient;
import org.example.farm.CropDefinition;
import org.example.farm.task.PlantSeedsTask;
import org.example.worker.task.TaskContext;
import org.example.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.time.Duration;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:game-session-test;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.jpa.show-sql=false"})
class GameSessionAccessTest {
    @Autowired
    GameSessionAccess access;
    @Autowired
    GameSessionRepository sessions;
    @Autowired
    UserRepository users;
    @MockitoBean
    GameSessionVerifier verifier;

    @Test
    void loadsOnlyLinkedCookieAndRequiresSuccessfulLiveVerification() throws Exception {
        var cookie = new GameCookie("session=stored-cookie");
        var saved = sessions.save(new GameSession("game-player", cookie, 555, 777));
        var admin = users.findByUsername("admin").orElseThrow();
        admin.setGameSession(saved);
        users.save(admin);
        when(verifier.valid(cookie)).thenReturn(true);
        assertTrue(access.status("admin").authenticated());
        assertEquals("game-player", access.status("admin").gameUsername());
        assertEquals(cookie, access.requireCookie("admin"));
        var loaded = access.requireSession("admin");
        assertEquals(saved.getId(), loaded.getId());
        assertEquals(555L, loaded.getPlayerId());
        assertEquals(777L, loaded.getFarmId());
        var client = new StubGameHttpClient(new GameHttpResult(200, "Peppers|60"));
        var context = new TaskContext(client, loaded, Duration.ZERO, Duration.ofSeconds(2));
        new PlantSeedsTask(new CropDefinition(11, 12, "unused"), 2).execute(context).requireValue();
        assertEquals("id=777&go=plantall", client.requests().getFirst().uri().getQuery());
        assertEquals(cookie.getRawValue(), client.requests().getFirst().headers().firstValue("Cookie").orElseThrow());
        assertFalse(access.status("player").authenticated());
        assertEquals(428, assertThrows(ResponseStatusException.class, () -> access.requireCookie("player")).getStatusCode().value());
        when(verifier.valid(cookie)).thenReturn(false);
        assertFalse(access.status("admin").authenticated());
        assertEquals(428, assertThrows(ResponseStatusException.class, () -> access.requireCookie("admin")).getStatusCode().value());
        assertEquals(428, assertThrows(ResponseStatusException.class, () -> access.requireSession("admin")).getStatusCode().value());
        when(verifier.valid(cookie)).thenThrow(new IOException("offline"));
        assertEquals(502, assertThrows(ResponseStatusException.class, () -> access.requireCookie("admin")).getStatusCode().value());
        assertEquals(cookie, users.findByUsername("admin").orElseThrow().getGameSession().getCookie());
    }

    @Test
    void legacySessionCanBeUpgradedWithoutReplacingDatabaseRecord() throws Exception {
        var cookie = new GameCookie("legacy=session");
        var saved = sessions.save(new GameSession("legacy-player", cookie));
        var player = users.findByUsername("player").orElseThrow();
        player.setGameSession(saved);
        users.save(player);
        when(verifier.valid(cookie)).thenReturn(true);

        assertEquals(cookie, access.requireCookie("player"));
        assertEquals(428, assertThrows(ResponseStatusException.class,
                () -> access.requireSession("player")).getStatusCode().value());
        var stored = sessions.findById(saved.getId()).orElseThrow();
        assertNull(stored.getPlayerId());
        assertNull(stored.getFarmId());
        stored.setGameIds(888, 999);
        sessions.saveAndFlush(stored);
        var loaded = access.requireSession("player");

        assertEquals(saved.getId(), loaded.getId());
        assertEquals(888L, loaded.getPlayerId());
        assertEquals(999L, loaded.getFarmId());
    }
}
