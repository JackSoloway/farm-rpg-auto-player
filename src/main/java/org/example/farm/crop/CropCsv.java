package org.example.farm.crop;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Component
class CropCsv {
    private static final String HEADER = "cropItemId;cropName;cropMultiplier;seedItemId;seedName;"
            + "purchasableSeed;plantingId;extraDropItemIds;sacrificingId;matchStatus";
    private final Path path;

    CropCsv(@Value("${farm.crops.file}") String file) {
        path = Path.of(file);
    }

    List<CropEntry> read() {
        try (var reader = Files.newBufferedReader(path)) {
            String header = reader.readLine();

            if (!HEADER.equals(header) && !("\uFEFF" + HEADER).equals(header)) {
                throw new IllegalArgumentException("Invalid crops CSV header");
            }

            List<CropEntry> entries = new ArrayList<>();
            int number = 1;
            String line;

            while ((line = reader.readLine()) != null) {
                number++;

                if (line.isBlank()) {
                    continue;
                }

                try {
                    entries.add(parse(line));
                } catch (IllegalArgumentException e) {
                    throw new IllegalArgumentException("CSV line " + number + ": " + e.getMessage(), e);
                }
            }

            if (entries.isEmpty()) {
                throw new IllegalArgumentException("Empty crop catalog");
            }

            return entries;
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read crops CSV", e);
        }
    }

    private CropEntry parse(String line) {
        String[] fields = line.split(";", -1);

        if (fields.length != 10 || !"matched".equals(fields[9].strip())) {
            throw new IllegalArgumentException("Expected ten columns and matched status");
        }

        boolean purchasable = switch (fields[5].strip()) {
            case "true" -> true;
            case "false" -> false;
            default -> throw new IllegalArgumentException("Expected true or false");
        };

        List<Long> drops = fields[7].isBlank() ? List.of() : Arrays.stream(fields[7].split("\\|", -1))
                .map(String::strip).map(Long::valueOf).toList();
        return new CropEntry(Long.parseLong(fields[0].strip()), Long.parseLong(fields[3].strip()),
                Integer.parseInt(fields[2].strip()), purchasable, fields[6], drops, fields[8]);
    }
}
