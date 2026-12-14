package org.example.farm.task;

import org.example.farm.FarmState;
import org.example.farm.FarmState.SeedBed;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import org.jsoup.Jsoup;

import java.net.URI;
import java.net.http.HttpRequest;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Pattern;

public record GetFarmStateTask() implements Task<FarmState> {
    private static final Pattern PLOT_STATUS = Pattern.compile(
            "(?<row>[1-9][0-9]*)(?<column>[1-4])-(?:[0-9]{1,2}(?:\\.[0-9]+)?|100(?:\\.0+)?)-(?<seconds>-?[0-9]+)");

    @Override
    public FarmState run(TaskContext context) {
        var layout = context.request(buildLayoutRequest(context), false,
                response -> parseLayout(response, context.farmId()));
        return context.request(buildStatusRequest(context), false, response -> parseStatus(response.body(), layout));
    }

    private HttpRequest buildLayoutRequest(TaskContext context) {
        return context.requestBuilder(URI.create("https://farmrpg.com/xfarm.php?id=" + context.farmId()))
                .GET()
                .build();
    }

    private HttpRequest buildStatusRequest(TaskContext context) {
        int cachebuster = ThreadLocalRandom.current().nextInt(1_000, 1_000_000);
        return context.requestBuilder(URI.create("https://farmrpg.com/worker.php?cachebuster="
                        + cachebuster + "&go=farmstatus&id=" + context.farmId()))
                .GET()
                .build();
    }

    private FarmLayout parseLayout(GameHttpResult response, long farmId) {
        var document = Jsoup.parse(response.body());
        var farms = document.select("[data-page=xfarm][data-farm-id=" + farmId + "]");

        if (farms.size() != 1) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Missing or ambiguous farm page");
        }

        var cropAreas = farms.first().select("#crops");

        if (cropAreas.size() != 1 || cropAreas.first().children().isEmpty()) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Missing farm plots");
        }

        var rows = cropAreas.first().children();
        var seedIds = new long[rows.size()][FarmState.COLUMNS];
        int occupied = 0;

        for (var row : rows) {
            if (!row.hasClass("row") || row.childrenSize() != FarmState.COLUMNS) {
                throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unrecognized farm row");
            }

            for (var plot : row.children()) {
                var plants = plot.select("img.cropitem");
                var plantingButtons = plot.select("a.plantseed");

                if (!plot.hasClass("col-25") || plants.size() + plantingButtons.size() != 1) {
                    throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unrecognized farm plot");
                }

                if (!plants.isEmpty()) {
                    seedIds[row.elementSiblingIndex()][plot.elementSiblingIndex()] =
                            parseSeedItemId(plants.first().attr("data-item-id"));
                    occupied++;
                }
            }
        }

        return new FarmLayout(seedIds, occupied);
    }

    private FarmState parseStatus(String body, FarmLayout layout) {
        var seedBeds = new SeedBed[layout.seedIds().length][FarmState.COLUMNS];
        int count = 0;
        long maximum = Long.MIN_VALUE;
        String status = body.strip();

        if (!status.isEmpty()) {
            String entries = status.endsWith(";") ? status.substring(0, status.length() - 1) : status;

            for (String entry : entries.split(";", -1)) {
                var match = PLOT_STATUS.matcher(entry);

                if (!match.matches()) {
                    throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid farm status entry");
                }

                int row = Integer.parseInt(match.group("row")) - 1;
                int column = Integer.parseInt(match.group("column")) - 1;

                if (row >= seedBeds.length || layout.seedIds()[row][column] == 0 || seedBeds[row][column] != null) {
                    throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unknown or duplicate farm plot");
                }

                long seconds = Long.parseLong(match.group("seconds"));
                seedBeds[row][column] = new SeedBed(layout.seedIds()[row][column], seconds);
                maximum = Math.max(maximum, seconds);
                count++;
            }
        }

        if (count != layout.occupied()) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Farm status missing occupied plots");
        }

        int total = seedBeds.length * FarmState.COLUMNS;
        return new FarmState(total, total - count, seedBeds, count == 0 ? 0 : maximum);
    }

    private long parseSeedItemId(String value) {
        try {
            if (!value.matches("[0-9]+")) {
                throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid planted seed ID");
            }

            long seedItemId = Long.parseLong(value);

            if (seedItemId <= 0) {
                throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid planted seed ID");
            }

            return seedItemId;
        } catch (NumberFormatException e) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid planted seed ID");
        }
    }

    private record FarmLayout(long[][] seedIds, int occupied) {
    }
}
