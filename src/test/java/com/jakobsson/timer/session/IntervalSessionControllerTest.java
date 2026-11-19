package com.jakobsson.timer.session;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class IntervalSessionControllerTest {

    @TempDir
    static Path dir;

    /** Each test gets a fresh context, and with it a new file, so tests don't see each other's sessions. */
    private static int fileCount;

    @DynamicPropertySource
    static void sessionsFile(DynamicPropertyRegistry registry) {
        registry.add("timer.sessions-file", () -> dir.resolve("sessions-" + fileCount++ + ".json").toString());
    }

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JsonMapper mapper;

    private static String body(String startedAt, int rounds) {
        return """
                {"startedAt":"%s","totalMs":1245000,"rounds":%d,"workMs":180000,"restMs":60000}
                """.formatted(startedAt, rounds);
    }

    private String create(String startedAt, int rounds) throws Exception {
        String json = mvc.perform(post("/api/sessions").contentType(MediaType.APPLICATION_JSON)
                        .content(body(startedAt, rounds)))
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(json).get("id").asString();
    }

    @Test
    void listIsEmptyAtFirst() throws Exception {
        mvc.perform(get("/api/sessions"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    @Test
    void createReturnsTheSavedSessionWithItsLocation() throws Exception {
        mvc.perform(post("/api/sessions").contentType(MediaType.APPLICATION_JSON)
                        .content(body("2026-11-19T17:32:05Z", 5)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.startedAt").value("2026-11-19T17:32:05Z"))
                .andExpect(jsonPath("$.totalMs").value(1245000))
                .andExpect(jsonPath("$.rounds").value(5))
                .andExpect(jsonPath("$.workMs").value(180000))
                .andExpect(jsonPath("$.restMs").value(60000));
    }

    @Test
    void locationPointsAtTheNewSession() throws Exception {
        var response = mvc.perform(post("/api/sessions").contentType(MediaType.APPLICATION_JSON)
                .content(body("2026-11-19T17:32:05Z", 5))).andReturn().getResponse();
        String id = mapper.readTree(response.getContentAsString()).get("id").asString();

        assertThat(response.getHeader("Location")).endsWith("/api/sessions/" + id);
    }

    @Test
    void listsNewestFirst() throws Exception {
        String older = create("2026-11-18T07:00:00Z", 3);
        String newer = create("2026-11-19T07:00:00Z", 4);

        mvc.perform(get("/api/sessions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(newer))
                .andExpect(jsonPath("$[1].id").value(older));
    }

    @Test
    void updateReplacesTheSession() throws Exception {
        String id = create("2026-11-19T17:32:05Z", 5);

        mvc.perform(put("/api/sessions/{id}", id).contentType(MediaType.APPLICATION_JSON)
                        .content(body("2026-11-19T17:32:05Z", 7)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.rounds").value(7));
        mvc.perform(get("/api/sessions"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].rounds").value(7));
    }

    @Test
    void updateOfUnknownIdIsNotFound() throws Exception {
        mvc.perform(put("/api/sessions/{id}", "nope").contentType(MediaType.APPLICATION_JSON)
                        .content(body("2026-11-19T17:32:05Z", 5)))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void deleteRemovesTheSession() throws Exception {
        String id = create("2026-11-19T17:32:05Z", 5);

        mvc.perform(delete("/api/sessions/{id}", id)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/sessions/{id}", id)).andExpect(status().isNotFound());
        mvc.perform(get("/api/sessions")).andExpect(content().json("[]"));
    }

    @Test
    void rejectsMissingStartTime() throws Exception {
        expectBadRequest("""
                {"totalMs":1245000,"rounds":5,"workMs":180000,"restMs":60000}""");
    }

    @Test
    void rejectsNegativeTotalTime() throws Exception {
        expectBadRequest("""
                {"startedAt":"2026-11-19T17:32:05Z","totalMs":-1,"rounds":5,"workMs":180000,"restMs":60000}""");
    }

    @Test
    void rejectsZeroWorkTime() throws Exception {
        expectBadRequest("""
                {"startedAt":"2026-11-19T17:32:05Z","totalMs":1245000,"rounds":5,"workMs":0,"restMs":60000}""");
    }

    private void expectBadRequest(String json) throws Exception {
        mvc.perform(post("/api/sessions").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(get("/api/sessions")).andExpect(content().json("[]"));
    }
}
