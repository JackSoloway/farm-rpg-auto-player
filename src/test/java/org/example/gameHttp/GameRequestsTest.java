package org.example.gameHttp;

import org.example.worker.task.TaskContext;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class GameRequestsTest {
    @Test
    void standaloneContextLoadsHeadersAndPreservesTimeoutOverride() {
        var context = new TaskContext(new StubGameHttpClient(new GameHttpResult(200, "offline")),
                new GameCookie("session=first"), Duration.ZERO, Duration.ofSeconds(20));
        var uri = URI.create("https://farmrpg.com/inventory.php");
        var request = context.requestBuilder(uri).build();
        var overridden = context.requestBuilder(uri, Duration.ofSeconds(5)).build();

        assertEquals("XMLHttpRequest", request.headers().firstValue("X-Requested-With").orElseThrow());
        assertEquals("ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7",
                request.headers().firstValue("Accept-Language").orElseThrow());
        assertEquals("u=0", request.headers().firstValue("Priority").orElseThrow());
        assertEquals("identity", request.headers().firstValue("Accept-Encoding").orElseThrow());
        assertEquals(request.headers(), overridden.headers());
        assertEquals(Duration.ofSeconds(20), request.timeout().orElseThrow());
        assertEquals(Duration.ofSeconds(5), overridden.timeout().orElseThrow());
    }

    @Test
    void sharedHeadersDoNotShareCookiesBetweenRequests() {
        var uri = URI.create("https://farmrpg.com/inventory.php");
        var timeout = Duration.ofSeconds(20);
        var first = GameRequests.builder(uri, new GameCookie("session=first"), timeout).build();
        var second = GameRequests.builder(uri, new GameCookie("session=second"), timeout).build();
        var anonymous = GameRequests.builder(uri, new GameCookie(""), timeout).build();

        assertEquals(List.of("session=first"), first.headers().allValues("Cookie"));
        assertEquals(List.of("session=second"), second.headers().allValues("Cookie"));
        assertTrue(anonymous.headers().allValues("Cookie").isEmpty());
        assertEquals(first.headers().firstValue("User-Agent"), second.headers().firstValue("User-Agent"));
        assertEquals(first.headers().firstValue("User-Agent"), anonymous.headers().firstValue("User-Agent"));
    }
}
