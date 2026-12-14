package org.example.gameAuth;

import com.sun.net.httpserver.HttpServer;
import org.example.auth.LoginRequest;
import org.example.gameHttp.GameCookie;
import org.example.user.AppUser;
import org.example.user.Role;
import org.example.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.example.TestGameIds.FARM_ID;
import static org.example.TestGameIds.PLAYER_ID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GameAuthServiceTest {
    private static final String HOME = """
            <div id='logged_in_userid'>%1$d</div>
            <a href='xfarm.php?id=%2$d'>My Farm</a>
            <a href='xfarm.php?id=%2$d'>My Farm</a>
            """;
    private final GameSessionRepository sessions = mock(GameSessionRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final AppUser user = new AppUser("app-player", "unused", Role.USER);

    @Test
    void loadsAuthenticatedHomeAndSavesIdsWithLatestCookies() throws Exception {
        when(users.findByUsername("app-player")).thenReturn(Optional.of(user));
        when(sessions.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        try (var server = new LoginServer()) {
            var cookie = service(server).login(new LoginRequest("game-player", "test-password"), "app-player");

            assertEquals(List.of("GET /", "POST /worker.php?go=login", "GET /"), server.requests);
            assertTrue(server.cookies.get(1).contains("base=initial"));
            assertTrue(server.cookies.get(2).contains("session=login"));
            assertTrue(cookie.getRawValue().contains("session=refreshed"));
            assertFalse(cookie.getRawValue().contains("session=login"));
            var session = user.getGameSession();
            assertEquals(PLAYER_ID, session.getPlayerId());
            assertEquals(FARM_ID, session.getFarmId());
            assertEquals(cookie, session.getCookie());
            verify(sessions).save(session);
            verify(users).save(user);
        }
    }

    @Test
    void reloginUpgradesExistingSession() throws Exception {
        var session = new GameSession("game-player", new GameCookie("session=old"));
        when(sessions.findByGameUsername("game-player")).thenReturn(Optional.of(session));
        when(sessions.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(users.findByUsername("app-player")).thenReturn(Optional.of(user));

        try (var server = new LoginServer()) {
            server.homeBody = HOME.formatted(555, 777);
            service(server).login(new LoginRequest("game-player", "test-password"), "app-player");

            assertSame(session, user.getGameSession());
            assertEquals(555L, session.getPlayerId());
            assertEquals(777L, session.getFarmId());
            assertTrue(session.getCookie().getRawValue().contains("session=refreshed"));
            verify(sessions).save(session);
        }
    }

    @Test
    void missingIdentityDoesNotOverwriteStoredSession() throws Exception {
        var cookie = new GameCookie("session=old");
        var session = new GameSession("game-player", cookie, 555, 777);
        when(sessions.findByGameUsername("game-player")).thenReturn(Optional.of(session));

        try (var server = new LoginServer()) {
            server.homeBody = "<html>Log in</html>";
            var error = assertThrows(ResponseStatusException.class,
                    () -> service(server).login(new LoginRequest("game-player", "test-password"), "app-player"));

            assertEquals(502, error.getStatusCode().value());
            assertEquals(3, server.requests.size());
            assertEquals(cookie, session.getCookie());
            assertEquals(555L, session.getPlayerId());
            assertEquals(777L, session.getFarmId());
            verify(sessions, never()).save(any());
            verifyNoInteractions(users);
        }
    }

    @Test
    void failedHomeStatusDoesNotSaveEvenWithValidHtml() throws Exception {
        try (var server = new LoginServer()) {
            server.homeStatus = 500;
            var error = assertThrows(ResponseStatusException.class,
                    () -> service(server).login(new LoginRequest("game-player", "test-password"), "app-player"));

            assertEquals(502, error.getStatusCode().value());
            verifyNoInteractions(sessions, users);
        }
    }

    @Test
    void rejectedLoginDoesNotLoadHomeOrSaveSession() throws Exception {
        try (var server = new LoginServer()) {
            server.loginBody = "invalid password";

            assertThrows(GameAuthFailedException.class,
                    () -> service(server).login(new LoginRequest("game-player", "test-password"), "app-player"));
            assertEquals(List.of("GET /", "POST /worker.php?go=login"), server.requests);
            verifyNoInteractions(sessions, users);
        }
    }

    private GameAuthService service(LoginServer server) {
        var base = URI.create("http://127.0.0.1:" + server.server.getAddress().getPort() + "/");
        return new GameAuthService(sessions, users, base, base.resolve("worker.php?go=login"));
    }

    private static class LoginServer implements AutoCloseable {
        private final HttpServer server;
        private final List<String> requests = new ArrayList<>();
        private final List<String> cookies = new ArrayList<>();
        private String homeBody = HOME.formatted(PLAYER_ID, FARM_ID);
        private String loginBody = "success";
        private int homeStatus = 200;

        private LoginServer() throws IOException {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/", exchange -> {
                try (exchange) {
                    requests.add(exchange.getRequestMethod() + " " + exchange.getRequestURI());
                    cookies.add(String.join("; ", exchange.getRequestHeaders().getOrDefault("Cookie", List.of())));
                    exchange.getRequestBody().readAllBytes();
                    String body;
                    String cookie;
                    int status = 200;

                    if (exchange.getRequestURI().getPath().equals("/worker.php")) {
                        body = loginBody;
                        cookie = "session=login; Path=/";
                    } else if (requests.size() == 1) {
                        body = "Login page";
                        cookie = "base=initial; Path=/";
                    } else {
                        body = homeBody;
                        cookie = "session=refreshed; Path=/";
                        status = homeStatus;
                    }

                    byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                    exchange.getResponseHeaders().add("Set-Cookie", cookie);
                    exchange.sendResponseHeaders(status, bytes.length);
                    exchange.getResponseBody().write(bytes);
                }
            });
            server.start();
        }

        @Override
        public void close() {
            server.stop(0);
        }
    }
}
