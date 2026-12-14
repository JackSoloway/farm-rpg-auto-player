package org.example.gameHttp;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.convert.DurationStyle;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;

@Configuration
public class GameHttpConfig {
    @Bean
    public Duration gameRequestTimeout(@Value("${app.game.request-timeout}") String value) {
        return DurationStyle.detectAndParse(value);
    }

    @Bean
    public GameHttpClient gameHttpClient(@Qualifier("gameRequestTimeout") Duration timeout) {
        return new RealGameHttpClient(timeout);
    }
}
