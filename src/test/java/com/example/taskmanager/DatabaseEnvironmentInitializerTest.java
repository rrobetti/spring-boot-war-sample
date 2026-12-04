package com.example.taskmanager;

import com.example.taskmanager.config.DatabaseEnvironmentInitializer;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;

class DatabaseEnvironmentInitializerTest {
    @Test
    void realStandaloneAndExternalWarApplicationsRegisterTheEnvironmentGuard() {
        assertThat(TaskManagerApplication.createApplication().getInitializers())
                .filteredOn(DatabaseEnvironmentInitializer.class::isInstance).hasSize(1);
        assertThat(new ExternalDeployment().application().getInitializers())
                .filteredOn(DatabaseEnvironmentInitializer.class::isInstance).hasSize(1);
    }

    @ParameterizedTest(name = "{0}, environment {1}")
    @MethodSource("invalidEnvironments")
    void registeredGuardRejectsMissingEmptyAndWhitespaceOsVariables(
            boolean external, Map<String, String> environment, String expectedVariable) throws Exception {
        new ApplicationContextRunner()
                .withInitializer(registeredGuard(external, environment))
                .withPropertyValues("H2_USERNAME=not-an-os-user", "H2_PASSWORD=not-an-os-password",
                        "spring.datasource.username=property-user", "spring.datasource.password = property-password")
                .run(context -> assertThat(context.getStartupFailure())
                        .isInstanceOf(IllegalStateException.class)
                        .hasMessageContaining(expectedVariable)
                        .hasMessageContaining("operating-system environment"));
    }

    static Stream<Arguments> invalidEnvironments() {
        return Stream.of(false, true).flatMap(external -> Stream.of(
                Arguments.of(external, Map.of(), "H2_USERNAME"),
                Arguments.of(external, Map.of("H2_PASSWORD", "test"), "H2_USERNAME"),
                Arguments.of(external, Map.of("H2_USERNAME", "test"), "H2_PASSWORD"),
                Arguments.of(external, Map.of("H2_USERNAME", "", "H2_PASSWORD", "test"), "H2_USERNAME"),
                Arguments.of(external, Map.of("H2_USERNAME", "test", "H2_PASSWORD", ""), "H2_PASSWORD"),
                Arguments.of(external, Map.of("H2_USERNAME", " \t", "H2_PASSWORD", "test"), "H2_USERNAME"),
                Arguments.of(external, Map.of("H2_USERNAME", "test", "H2_PASSWORD", " \t"), "H2_PASSWORD")));
    }

    @ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(booleans = {false, true})
    void osValuesOverrideAllDatasourceAndLookalikeProperties(boolean external) throws Exception {
        new ApplicationContextRunner()
                .withInitializer(registeredGuard(external,
                        Map.of("H2_USERNAME", "os-test-user", "H2_PASSWORD", "os-test-password")))
                .withPropertyValues("H2_USERNAME=property-user", "H2_PASSWORD=property-password",
                        "spring.datasource.username=property-user", "spring.datasource.password = property-password")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context.getEnvironment().getProperty("spring.datasource.username"))
                            .isEqualTo("os-test-user");
                    assertThat(context.getEnvironment().getProperty("spring.datasource.password"))
                            .isEqualTo("os-test-password");
                });
    }

    @SuppressWarnings("unchecked")
    private ApplicationContextInitializer<ConfigurableApplicationContext> registeredGuard(
            boolean external, Map<String, String> environment) throws Exception {
        SpringApplication application = external ? new ExternalDeployment().application()
                : TaskManagerApplication.createApplication();
        var initializer = application.getInitializers().stream()
                .filter(DatabaseEnvironmentInitializer.class::isInstance).findFirst().orElseThrow();
        return (ApplicationContextInitializer<ConfigurableApplicationContext>) initializer.getClass()
                .getConstructor(Map.class).newInstance(environment);
    }

    private static class ExternalDeployment extends TaskManagerApplication {
        SpringApplication application() {
            return configure(new SpringApplicationBuilder()).build();
        }
    }
}
