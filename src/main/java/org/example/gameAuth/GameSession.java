package org.example.gameAuth;

import org.example.gameHttp.GameCookie;

import jakarta.persistence.*;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "game_sessions")
public class GameSession {
    private static final int _gameUsernameLength = 64;
    private static final int _cookieLength = 2048;
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Nullable
    private Long id;
    @Column(nullable = false, unique = true, length = _gameUsernameLength)
    private String gameUsername;
    @Convert(converter = GameCookieConverter.class)
    @Column(nullable = false, length = _cookieLength)
    private GameCookie cookie;
    // Nullable so existing stored sessions can be upgraded by logging in again.
    @Column(name = "player_id")
    @Nullable
    private Long playerId;
    @Column(name = "farm_id")
    @Nullable
    private Long farmId;

    protected GameSession() {
    }

    public GameSession(String gameUsername, GameCookie cookie) {
        this.gameUsername = gameUsername;
        this.cookie = cookie;
    }

    public GameSession(String gameUsername, GameCookie cookie, long playerId, long farmId) {
        this(gameUsername, cookie);
        setGameIds(playerId, farmId);
    }

    @Nullable
    public Long getId() {
        return id;
    }

    public String getGameUsername() {
        return gameUsername;
    }

    public GameCookie getCookie() {
        return cookie;
    }

    public void setCookie(GameCookie cookie) {
        this.cookie = cookie;
    }

    @Nullable
    public Long getPlayerId() {
        return playerId;
    }

    @Nullable
    public Long getFarmId() {
        return farmId;
    }

    public void setGameIds(long playerId, long farmId) {
        if (playerId <= 0 || farmId <= 0) {
            throw new IllegalArgumentException("Game player and farm IDs must be positive");
        }

        this.playerId = playerId;
        this.farmId = farmId;
    }
}

