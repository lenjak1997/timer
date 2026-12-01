package com.jakobsson.timer.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class HistoryPageConfigTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void servesTheHistoryAppsIndexPage() throws Exception {
        mockMvc.perform(get("/history/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/history/index.html"));
    }

    @Test
    void addsTheTrailingSlash() throws Exception {
        mockMvc.perform(get("/history"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/history/"));
    }
}
