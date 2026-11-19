package com.jakobsson.timer.session;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.Instant;

/** What the client sends to save a session: everything except the id, which the server sets. */
public record IntervalSessionRequest(
        @NotNull Instant startedAt,
        @NotNull @PositiveOrZero Long totalMs,
        @NotNull @PositiveOrZero Integer rounds,
        @NotNull @Positive Long workMs,
        @NotNull @Positive Long restMs) {
}
