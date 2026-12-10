package com.jakobsson.timer.session;

import java.time.Instant;

/**
 * A saved interval training session.
 *
 * @param startedAt when Start was first pressed
 * @param totalMs   active interval time, pauses not counted
 * @param rounds    rounds whose work phase was finished
 * @param workMs    the work setting
 * @param restMs    the rest setting
 */
public record IntervalSession(String id, Instant startedAt, long totalMs, int rounds, long workMs, long restMs) {

    static IntervalSession of(String id, IntervalSessionRequest request) {
        return new IntervalSession(id, request.startedAt(), request.totalMs(), request.rounds(),
                request.workMs(), request.restMs());
    }
}
