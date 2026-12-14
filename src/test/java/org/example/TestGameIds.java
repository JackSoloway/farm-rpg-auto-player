package org.example;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.util.Properties;

public final class TestGameIds {
    public static final long FARM_ID;
    public static final long PLAYER_ID;

    static {
        var settings = new Properties();

        try (var reader = Files.newBufferedReader(Path.of("buy-seeds-check.local.properties"))) {
            settings.load(reader);
        } catch (NoSuchFileException ignored) {
            // Offline tests also run without local account settings.
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }

        FARM_ID = Long.parseLong(settings.getProperty("FARM_ID", "20001"));
        PLAYER_ID = Long.parseLong(settings.getProperty("PLAYER_ID", "10001"));
    }

    private TestGameIds() {
    }
}
