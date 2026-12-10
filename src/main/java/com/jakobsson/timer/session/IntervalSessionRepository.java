package com.jakobsson.timer.session;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static java.nio.file.StandardCopyOption.ATOMIC_MOVE;
import static java.nio.file.StandardCopyOption.REPLACE_EXISTING;

/**
 * Keeps saved sessions in one JSON file. The file is read once at startup and rewritten on every change;
 * each write goes to a temp file that is then moved into place, so a crash never leaves a half-written file.
 */
@Repository
public class IntervalSessionRepository {

    private static final TypeReference<List<IntervalSession>> LIST_TYPE = new TypeReference<>() {
    };
    private static final Comparator<IntervalSession> NEWEST_FIRST =
            Comparator.comparing(IntervalSession::startedAt).reversed();

    private final Path file;
    private final JsonMapper mapper;
    private final List<IntervalSession> sessions;

    public IntervalSessionRepository(@Value("${timer.sessions-file}") Path file, JsonMapper mapper) {
        this.file = file.toAbsolutePath();
        this.mapper = mapper;
        this.sessions = load();
    }

    /** All sessions, newest first. */
    public synchronized List<IntervalSession> findAll() {
        return sessions.stream().sorted(NEWEST_FIRST).toList();
    }

    public synchronized IntervalSession create(IntervalSessionRequest request) {
        IntervalSession session = IntervalSession.of(UUID.randomUUID().toString(), request);
        sessions.add(session);
        save();
        return session;
    }

    /** Replaces the session with this id, or returns empty if there is none. */
    public synchronized Optional<IntervalSession> update(String id, IntervalSessionRequest request) {
        for (int i = 0; i < sessions.size(); i++) {
            if (sessions.get(i).id().equals(id)) {
                IntervalSession session = IntervalSession.of(id, request);
                sessions.set(i, session);
                save();
                return Optional.of(session);
            }
        }
        return Optional.empty();
    }

    /** Removes the session with this id; false if there was none. */
    public synchronized boolean delete(String id) {
        boolean removed = sessions.removeIf(session -> session.id().equals(id));
        if (removed) {
            save();
        }
        return removed;
    }

    private List<IntervalSession> load() {
        if (Files.notExists(file)) {
            return new ArrayList<>();
        }
        try (InputStream in = Files.newInputStream(file)) {
            return new ArrayList<>(mapper.readValue(in, LIST_TYPE));
        } catch (IOException | JacksonException e) {
            // Refuse to start rather than overwrite a file we could not read.
            throw new IllegalStateException("Could not read saved sessions from " + file, e);
        }
    }

    private void save() {
        try {
            Path dir = file.getParent();
            Files.createDirectories(dir);
            Path temp = Files.createTempFile(dir, file.getFileName().toString(), ".tmp");
            try {
                try (OutputStream out = Files.newOutputStream(temp)) {
                    mapper.writerWithDefaultPrettyPrinter().writeValue(out, sessions);
                }
                Files.move(temp, file, ATOMIC_MOVE, REPLACE_EXISTING);
            } finally {
                Files.deleteIfExists(temp);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not save sessions to " + file, e);
        }
    }
}
