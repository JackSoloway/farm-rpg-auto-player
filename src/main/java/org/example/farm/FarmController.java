package org.example.farm;

import org.example.farm.crop.FarmCropService;
import org.example.farm.crop.dto.FarmCropResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class FarmController {
    private final FarmCropService crops;

    public FarmController(FarmCropService crops) {
        this.crops = crops;
    }

    @GetMapping("/farm/crops")
    public List<FarmCropResponse> getCrops() {
        return crops.readCatalog();
    }
}
