package org.example.farm;

import org.example.farm.FarmState.SeedBed;
import org.example.farm.task.GetFarmStateTask;
import org.example.gameAuth.GameSession;
import org.example.gameHttp.GameCookie;
import org.example.gameHttp.GameHttpClient;
import org.example.gameHttp.GameHttpResult;
import org.example.gameHttp.StubGameHttpClient;
import org.example.worker.task.TaskContext;
import org.example.worker.task.TaskError;
import org.example.worker.task.TaskResult;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpRequest;
import java.util.ArrayList;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

import static org.example.TestGameIds.FARM_ID;
import static org.example.TestGameIds.PLAYER_ID;
import static org.junit.jupiter.api.Assertions.*;

class GetFarmStateTaskTest {
    private static final long OTHER_FARM_ID = FARM_ID == 7654321 ? 7654322 : 7654321;
    private static final String FREE = "<div class='col-25'><a class='plantseed'>Plant</a></div>";

    private FarmState firstTwoOccupied(long first, long second) {
        var beds = new SeedBed[2][4];
        beds[0][0] = new SeedBed(20, first);
        beds[0][1] = new SeedBed(12, second);
        return new FarmState(8, 6, beds, Math.max(first, second));
    }

    @Test
    void requestsFarmPageAndParsesSuppliedRipeHarvest() throws IOException {
        var client = new FarmClient(ripeFarm(), "12-100--357;11-100--300;");
        var state = new GetFarmStateTask().execute(context(client)).requireValue();

        assertEquals(firstTwoOccupied(-300, -357), state);
        assertFalse(state.available());
        assertEquals(2, client.requests.size());
        var request = client.requests.getFirst();
        assertEquals(URI.create("https://farmrpg.com/xfarm.php?id=" + FARM_ID), request.uri());
        request = client.requests.getLast();
        assertTrue(request.uri().toString().matches(
                "https://farmrpg[.]com/worker[.]php[?]cachebuster=[1-9][0-9]{3,5}&go=farmstatus&id=" + FARM_ID));
        assertEquals("GET", request.method());
        assertTrue(request.bodyPublisher().isEmpty());
        assertEquals("test=offline", request.headers().firstValue("Cookie").orElseThrow());
        assertEquals(Duration.ofSeconds(20), request.timeout().orElseThrow());
    }

    @Test
    void usesSessionFarmIdForRequestAndResponseValidation() throws IOException {
        var cookie = new GameCookie("test=offline");
        var session = new GameSession("other-player", cookie, 1234567, OTHER_FARM_ID);
        var client = new FarmClient(ripeFarm(OTHER_FARM_ID), "11-100--300;12-100--357;");
        var context = new TaskContext(client, session, Duration.ZERO, Duration.ofSeconds(20));

        assertEquals(firstTwoOccupied(-300, -357),
                new GetFarmStateTask().execute(context).requireValue());
        assertEquals(URI.create("https://farmrpg.com/xfarm.php?id=" + OTHER_FARM_ID), client.requests.getFirst().uri());
        assertTrue(client.requests.getLast().uri().getQuery().endsWith("&go=farmstatus&id=" + OTHER_FARM_ID));
        var wrongFarm = new StubGameHttpClient(new GameHttpResult(200, ripeFarm()));
        var failure = assertInstanceOf(TaskResult.Failure.class, new GetFarmStateTask().execute(
                new TaskContext(wrongFarm, session, Duration.ZERO, Duration.ofSeconds(20))));

        assertEquals(TaskError.Code.INVALID_RESPONSE, failure.error().code());
    }

    @Test
    void growingAndRipeCropsAreBothOccupied() throws IOException {
        assertEquals(firstTwoOccupied(109, 0),
                parse(ripeFarm(), "11-20.21-109;12-100-0;"));
    }

    @Test
    void parsesTwoRowsWithSignedSeconds() {
        String plot = "<div class='col-25'><img class='cropitem' data-item-id='12'></div>";
        String page = farmPage(plot.repeat(4) + "</div><div class='row'>" + plot.repeat(3)
                + plot.replace("'12'", "'20'"));
        String status = "11-20.21-2298;12-20.21-2298;13-20.21-2298;14-20.21-2298;"
                + "21-20.21-2298;22-20.21-2298;23-20.21-2298;24-100--2298;";

        var state = parse(page, status);
        var growing = new SeedBed(12, 2298);
        assertEquals(8, state.totalPlots());
        assertEquals(0, state.freePlots());
        assertEquals(2298, state.maxGrowTime());
        assertArrayEquals(new SeedBed[][]{
                {growing, growing, growing, growing},
                {growing, growing, growing, new SeedBed(20, -2298)}
        }, state.seedBeds());
    }

    @Test
    void rejectsMalformedOrInconsistentStatus() throws IOException {
        String page = ripeFarm();

        for (String status : List.of("", "11-100-0;", "11-100-0;11-100-0;", "11-100-0;13-100-0;",
                "11-100-0;12-101-1;", "11-100-0;12-100-9223372036854775808;", "11-100-0;12-100--;", "login")) {
            var client = new FarmClient(page, status);
            var failure = assertInstanceOf(TaskResult.Failure.class, new GetFarmStateTask().execute(context(client)));
            assertEquals(TaskError.Code.INVALID_RESPONSE, failure.error().code());
        }
    }

    @Test
    void completelyFreeFarmIsAvailable() {
        String freePlot = "<div class='col-25'><span><a class='plantseed'>Plant</a></span></div>";
        var state = parse(farmPage(freePlot.repeat(4) + "</div><div class='row'>" + freePlot.repeat(4)), "");

        assertEquals(new FarmState(8, 8, new SeedBed[2][4], 0), state);
        assertTrue(state.available());
    }

    @Test
    void preservesSeparateTimersForSameSeedAndGaps() {
        String growingPlot = "<div class='col-25'><img class='cropitem' data-item-id='12' data-seconds='30'></div>";
        String ripePlot = "<div class='col-25'><img class='cropitem harvest' data-item-id='12' data-seconds='-5'></div>";
        var state = parse(farmPage(FREE + growingPlot + FREE + ripePlot), "14-100--5;12-10-30;");

        assertEquals(2, state.freePlots());
        assertEquals(30, state.maxGrowTime());
        assertArrayEquals(new SeedBed[]{null, new SeedBed(12, 30), null, new SeedBed(12, -5)}, state.seedBeds()[0]);
        assertFalse(state.available());
    }

    @Test
    void supportsTwoDigitRows() {
        String page = farmPage((FREE.repeat(4) + "</div><div class='row'>").repeat(9)
                + FREE.repeat(3) + "<div class='col-25'><img class='cropitem' data-item-id='42'></div>");
        var state = parse(page, "104-100--7;");

        assertEquals(40, state.totalPlots());
        assertEquals(39, state.freePlots());
        assertEquals(-7, state.maxGrowTime());
        assertEquals(new SeedBed(42, -7), state.seedBeds()[9][3]);
    }

    @Test
    void snapshotOwnsItsRows() {
        var beds = new SeedBed[1][4];
        beds[0][1] = new SeedBed(12, 5);
        var state = new FarmState(4, 3, beds, 5);
        beds[0][1] = null;
        state.seedBeds()[0][1] = null;
        assertEquals(new SeedBed(12, 5), state.seedBeds()[0][1]);
    }

    @Test
    void ignoresPlotLikeElementsOutsideCropsArea() {
        String page = farmPage(FREE.repeat(4))
                + "<div class='row'><div class='col-25'><img class='cropitem' data-item-id='99'></div></div>";

        assertEquals(new FarmState(4, 4, new SeedBed[1][4], 0), parse(page, ""));
    }

    @Test
    void rejectsMissingWrongAndAmbiguousFarmMarkup() throws IOException {
        String ripe = ripeFarm();

        for (String body : List.of("", "<html>Login</html>", "<div id='crops'></div>",
                "<div data-page='xfarm' data-farm-id='" + FARM_ID + "'></div>",
                "<div data-page='xfarm' data-farm-id='" + FARM_ID + "'><div id='crops'></div></div>",
                farmPage(""), ripe.replace("data-farm-id=\"" + FARM_ID + "\"", "data-farm-id=\"" + OTHER_FARM_ID + "\""),
                ripe + ripe, ripe.replace("<div id=\"croparea_holding\"", "<div id=\"crops\""))) {
            assertInvalid(body);
        }
    }

    @Test
    void rejectsUnrecognizedAndAmbiguousPlots() {
        assertInvalid(farmPage(FREE.repeat(3)));
        assertInvalid(farmPage(FREE.repeat(5)));

        for (String plot : List.of("<div class='col-25'></div>",
                "<div class='col-25'><img class='unknown'></div>",
                "<div class='col-50'><a class='plantseed'>Plant</a></div>",
                "<div class='col-25'><a class='plantseed'></a><img class='cropitem' data-item-id='12'></div>",
                "<div class='col-25'><a class='plantseed'></a><a class='plantseed'></a></div>",
                "<div class='col-25'><img class='cropitem' data-item-id='12'><img class='cropitem' data-item-id='20'></div>")) {
            assertInvalid(farmPage(plot + FREE.repeat(3)));
        }

        assertInvalid(farmPage(FREE.repeat(4))
                .replace("class='row'", "class='unknown'"));
    }

    @Test
    void rejectsMissingInvalidAndOverflowingSeedIds() {
        for (String seedId : List.of("", "0", "-1", "abc", "1.5", "+12", "9223372036854775808")) {
            assertInvalid(farmPage(FREE.repeat(3) + "<div class='col-25'><img class='cropitem' data-item-id='" + seedId + "'></div>"));
        }

        assertInvalid(farmPage(FREE.repeat(3) + "<div class='col-25'><img class='cropitem'></div>"));
    }

    @Test
    void failedHttpStatusIsNotParsedOrRetried() throws IOException {
        var client = new StubGameHttpClient(new GameHttpResult(500, ripeFarm()));
        var failure = assertInstanceOf(TaskResult.Failure.class, new GetFarmStateTask().execute(context(client)));

        assertEquals(TaskError.Code.HTTP_ERROR, failure.error().code());
        assertEquals(1, client.requests().size());
    }

    private FarmState parse(String body, String status) {
        return new GetFarmStateTask().execute(context(new FarmClient(body, status)))
                .requireValue();
    }

    private void assertInvalid(String body) {
        var client = new StubGameHttpClient(new GameHttpResult(200, body));
        var failure = assertInstanceOf(TaskResult.Failure.class, new GetFarmStateTask().execute(context(client)));

        assertEquals(TaskError.Code.INVALID_RESPONSE, failure.error().code());
        assertEquals(1, client.requests().size());
    }

    private TaskContext context(GameHttpClient client) {
        var session = new GameSession("test-player", new GameCookie("test=offline"), PLAYER_ID, FARM_ID);
        return new TaskContext(client, session, Duration.ZERO, Duration.ofSeconds(20));
    }

    private String farmPage(String plots) {
        return "<div data-page='xfarm' data-farm-id='" + FARM_ID + "'><div id='crops'><div class='row'>"
                + plots + "</div></div></div>";
    }

    private String ripeFarm() throws IOException {
        return ripeFarm(FARM_ID);
    }

    private String ripeFarm(long farmId) throws IOException {
        try (var input = getClass().getResourceAsStream("/farm/ripe-farm.html")) {
            assertNotNull(input);
            return new String(input.readAllBytes(), StandardCharsets.UTF_8)
                    .replace("${FARM_ID}", Long.toString(farmId));
        }
    }

    private static final class FarmClient implements GameHttpClient {
        private final List<HttpRequest> requests = new ArrayList<>();
        private final String page;
        private final String status;

        private FarmClient(String page, String status) {
            this.page = page;
            this.status = status;
        }

        @Override
        public GameHttpResult send(HttpRequest request) {
            requests.add(request);
            return new GameHttpResult(200, requests.size() == 1 ? page : status);
        }
    }
}
