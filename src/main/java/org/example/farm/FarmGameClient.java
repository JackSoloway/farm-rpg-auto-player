package org.example.farm;

import org.example.gameHttp.GameCookie;
import java.io.IOException;

/** Each method performs at most one request, validates the body, and never retries. */
public interface FarmGameClient {
    long inventoryLimit(GameCookie cookie) throws IOException, InterruptedException;

    long itemQuantity(GameCookie cookie, long itemId) throws IOException, InterruptedException;

    FarmState farmState(GameCookie cookie) throws IOException, InterruptedException;

    long buySeeds(GameCookie cookie, CropDefinition crop, long quantity) throws IOException, InterruptedException;

    Confirmation setSeeds(GameCookie cookie, CropDefinition crop) throws IOException, InterruptedException;

    PlantingResult plant(GameCookie cookie, CropDefinition crop, int plots) throws IOException, InterruptedException;

    HarvestResult harvest(GameCookie cookie, CropDefinition crop) throws IOException, InterruptedException;

    enum Confirmation {
        CONFIRMED
    }
}
