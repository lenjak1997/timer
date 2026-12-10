package com.jakobsson.timer.session;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/api/sessions")
public class IntervalSessionController {

    private final IntervalSessionRepository repository;

    public IntervalSessionController(IntervalSessionRepository repository) {
        this.repository = repository;
    }

    /** All saved sessions, newest first. */
    @GetMapping
    public List<IntervalSession> list() {
        return repository.findAll();
    }

    @PostMapping
    public ResponseEntity<IntervalSession> create(@Valid @RequestBody IntervalSessionRequest request) {
        IntervalSession session = repository.create(request);
        var location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(session.id()).toUri();
        return ResponseEntity.created(location).body(session);
    }

    @PutMapping("/{id}")
    public IntervalSession update(@PathVariable String id, @Valid @RequestBody IntervalSessionRequest request) {
        return repository.update(id, request).orElseThrow(() -> notFound(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        if (!repository.delete(id)) {
            throw notFound(id);
        }
    }

    private static ResponseStatusException notFound(String id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "No session with id " + id);
    }
}
