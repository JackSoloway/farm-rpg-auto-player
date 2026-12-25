package org.example.farm.crop;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.io.UncheckedIOException;

@RestController
@RequestMapping("/farm/crops")
public class FarmCropAdminController {
    private final FarmCropImportService importer;
    private final CropCsv csv;

    public FarmCropAdminController(FarmCropImportService importer, CropCsv csv) {
        this.importer = importer;
        this.csv = csv;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FarmCropImportService.Counts add(@RequestBody CropEntry entry) {
        return importer.add(entry);
    }

    @PostMapping("/reload")
    public FarmCropImportService.Counts reload() {
        return importer.importCsv(csv.read());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String invalidEntry(IllegalArgumentException error) {
        return error.getMessage();
    }

    @ExceptionHandler(UncheckedIOException.class)
    @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
    public String unavailable() {
        return "Cannot read crops CSV";
    }
}
