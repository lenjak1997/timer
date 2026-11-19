package com.jakobsson.timer.session;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class IntervalSessionRepositoryTest {

    private final JsonMapper mapper = JsonMapper.builder().build();

    @TempDir
    Path dir;
    private Path file;

    @BeforeEach
    void setUp() {
        // A folder that does not exist yet, to check it gets created.
        file = dir.resolve("data/interval-sessions.json");
    }

    private IntervalSessionRepository repository() {
        return new IntervalSessionRepository(file, mapper);
    }

    private static IntervalSessionRequest request(String startedAt, int rounds) {
        return new IntervalSessionRequest(Instant.parse(startedAt), 1_245_000L, rounds, 180_000L, 60_000L);
    }

    @Test
    void startsEmptyWhenThereIsNoFile() {
        assertThat(repository().findAll()).isEmpty();
        assertThat(file).doesNotExist();
    }

    @Test
    void createdSessionsSurviveARestart() {
        IntervalSession created = repository().create(request("2026-11-19T17:32:05Z", 5));

        assertThat(created.id()).isNotBlank();
        assertThat(repository().findAll()).containsExactly(created);
    }

    @Test
    void listsNewestFirst() {
        IntervalSessionRepository repository = repository();
        IntervalSession older = repository.create(request("2026-11-18T07:00:00Z", 3));
        IntervalSession newer = repository.create(request("2026-11-19T07:00:00Z", 4));
        IntervalSession oldest = repository.create(request("2026-11-17T07:00:00Z", 2));

        assertThat(repository.findAll()).containsExactly(newer, older, oldest);
    }

    @Test
    void updateReplacesTheSessionAndKeepsItsId() {
        IntervalSessionRepository repository = repository();
        IntervalSession created = repository.create(request("2026-11-19T17:32:05Z", 5));

        var updated = repository.update(created.id(), request("2026-11-19T17:32:05Z", 7));

        assertThat(updated).hasValueSatisfying(session -> {
            assertThat(session.id()).isEqualTo(created.id());
            assertThat(session.rounds()).isEqualTo(7);
        });
        assertThat(repository().findAll()).singleElement().extracting(IntervalSession::rounds).isEqualTo(7);
    }

    @Test
    void updateOfUnknownIdReturnsEmpty() {
        assertThat(repository().update("nope", request("2026-11-19T17:32:05Z", 5))).isEmpty();
        assertThat(file).doesNotExist();
    }

    @Test
    void deleteRemovesTheSession() {
        IntervalSessionRepository repository = repository();
        IntervalSession keep = repository.create(request("2026-11-18T07:00:00Z", 3));
        IntervalSession remove = repository.create(request("2026-11-19T07:00:00Z", 4));

        assertThat(repository.delete(remove.id())).isTrue();
        assertThat(repository.delete(remove.id())).isFalse();
        assertThat(repository().findAll()).containsExactly(keep);
    }

    @Test
    void writesReadableJsonAndNoLeftoverTempFiles() throws Exception {
        repository().create(request("2026-11-19T17:32:05Z", 5));

        JsonNode json = mapper.readTree(file.toFile());
        assertThat(json.isArray()).isTrue();
        assertThat(json.get(0).get("startedAt").asString()).isEqualTo("2026-11-19T17:32:05Z");
        assertThat(json.get(0).get("rounds").asInt()).isEqualTo(5);
        try (var files = Files.list(file.getParent())) {
            assertThat(files).containsExactly(file);
        }
    }

    @Test
    void refusesToStartWithAnInvalidFile() throws Exception {
        Files.createDirectories(file.getParent());
        Files.writeString(file, "not json");

        assertThatThrownBy(this::repository)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining(file.toString());
    }
}
