package com.example.taskmanager.config;

import java.util.Map;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.MapPropertySource;

public class DatabaseEnvironmentInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {
    private final Map<String, String> environment;

    public DatabaseEnvironmentInitializer() {
        this(System.getenv());
    }

    public DatabaseEnvironmentInitializer(Map<String, String> environment) {
        this.environment = Map.copyOf(environment);
    }

    @Override
    public void initialize(ConfigurableApplicationContext applicationContext) {
        String username = required("H2_USERNAME");
        String password = required("H2_PASSWORD");
        applicationContext.getEnvironment().getPropertySources().addFirst(
                new MapPropertySource("validatedDatabaseEnvironment", Map.of(
                        "spring.datasource.username", username,
                        "spring.datasource.password", password)));
    }

    private String required(String name) {
        String value = environment.get(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Required operating-system environment variable " + name + " is missing or blank");
        }
        return value;
    }
}
