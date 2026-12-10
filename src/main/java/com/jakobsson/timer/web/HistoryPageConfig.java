package com.jakobsson.timer.web;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Serves the React History app, which the build copies to {@code static/history}. Spring Boot only
 * serves {@code index.html} for the root folder, so {@code /history/} needs its own rule.
 */
@Configuration
public class HistoryPageConfig implements WebMvcConfigurer {

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        // Without the trailing slash, the app's relative asset paths would not resolve.
        registry.addRedirectViewController("/history", "/history/");
        registry.addViewController("/history/").setViewName("forward:/history/index.html");
    }
}
