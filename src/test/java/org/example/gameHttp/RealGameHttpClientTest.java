package org.example.gameHttp;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;

/** Real HTTP over loopback only: never contacts the game or any external host. */
class RealGameHttpClientTest {
    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void timesOutAfterHeadersAndPartialBody(boolean chunked) throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var bodyStarted = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        server.createContext("/", exchange -> {
            try (exchange) {
                exchange.sendResponseHeaders(200, chunked ? 0 : 100);
                exchange.getResponseBody().write("partial".getBytes(StandardCharsets.UTF_8));
                exchange.getResponseBody().flush();
                bodyStarted.countDown();
                release.await(10, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        server.start();

        try {
            var request = request(server).timeout(Duration.ofSeconds(2)).build();
            assertTimeoutPreemptively(Duration.ofSeconds(6), () ->
                    assertThrows(HttpTimeoutException.class, () -> new RealGameHttpClient(Duration.ofSeconds(2)).send(request)));
            assertEquals(0, bodyStarted.getCount(), "Must exercise body timeout, not just header timeout");
            assertEquals(1, release.getCount(), "Client must return before server finishes the response");
        } finally {
            release.countDown();
            server.stop(0);
        }
    }

    @Test
    void returnsCompleteBodyAndPreservesErrorStatus() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        byte[] first = "Первая часть ".getBytes(StandardCharsets.UTF_8);
        byte[] second = "и конец".getBytes(StandardCharsets.UTF_8);
        server.createContext("/", exchange -> {
            try (exchange) {
                exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=UTF-8");
                exchange.sendResponseHeaders(503, first.length + second.length);
                exchange.getResponseBody().write(first);
                exchange.getResponseBody().flush();
                exchange.getResponseBody().write(second);
            }
        });

        server.start();

        try {
            var result = new RealGameHttpClient(Duration.ofSeconds(2)).send(request(server).build());
            assertEquals(503, result.statusCode());
            assertEquals("Первая часть и конец", result.body());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void interruptionStopsWaitingForUnfinishedBody() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var bodyStarted = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var finished = new CountDownLatch(1);
        var failure = new AtomicReference<Throwable>();
        server.createContext("/", exchange -> {
            try (exchange) {
                exchange.sendResponseHeaders(200, 100);
                exchange.getResponseBody().write(1);
                exchange.getResponseBody().flush();
                bodyStarted.countDown();
                release.await(10, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        server.start();
        var request = request(server).timeout(Duration.ofSeconds(30)).build();
        var caller = Thread.ofPlatform().daemon().unstarted(() -> {
            try {
                new RealGameHttpClient(Duration.ofSeconds(2)).send(request);
            } catch (Throwable e) {
                failure.set(e);
            } finally {
                finished.countDown();
            }
        });

        try {
            caller.start();
            assertTrue(bodyStarted.await(5, TimeUnit.SECONDS));
            caller.interrupt();
            assertTrue(finished.await(3, TimeUnit.SECONDS));
            assertInstanceOf(InterruptedException.class, failure.get());
        } finally {
            caller.interrupt();
            release.countDown();
            server.stop(0);
            caller.join(3000);
        }
    }

    private HttpRequest.Builder request(HttpServer server) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/"));
    }
}
