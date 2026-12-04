package com.example.taskmanager;

import com.example.taskmanager.entity.Task;
import com.example.taskmanager.entity.TaskPriority;
import com.example.taskmanager.entity.TaskStatus;
import com.example.taskmanager.repository.TaskRepository;
import jakarta.validation.ConstraintViolationException;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.function.Consumer;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.core.env.Environment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

@DataJpaTest(properties = "spring.datasource.url=jdbc:h2:mem:repository-tests;DB_CLOSE_DELAY=-1", showSql = false)
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class TaskRepositoryTest {
    @Autowired TaskRepository repository;
    @Autowired EntityManager entityManager;
    @Autowired DataSource dataSource;
    @Autowired Environment environment;

    @Test
    void persistsEnumsDatesLargeDescriptionAndLifecycleTimestampsInH2() throws Exception {
        assertThat(environment.getProperty("spring.datasource.password")).isEqualTo("test-only-password");
        try (var connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getDatabaseProductName()).isEqualTo("H2");
            assertThat(connection.getMetaData().getUserName()).isEqualToIgnoringCase("test_user");
        }
        Task task = new Task();
        task.setTitle("Persistence test");
        task.setDescription("<p>" + "rich text ".repeat(1000) + "</p>");
        task.setStatus(TaskStatus.IN_PROGRESS);
        task.setPriority(TaskPriority.LOW);
        task.setDueDate(LocalDate.of(2027, 2, 20));
        repository.saveAndFlush(task);
        Long id = task.getId();
        LocalDateTime createdAt = task.getCreatedAt();
        assertThat(createdAt).isNotNull();
        assertThat(task.getUpdatedAt()).isEqualTo(createdAt);
        entityManager.clear();

        Task stored = repository.findById(id).orElseThrow();
        assertThat(stored.getDescription()).isEqualTo(task.getDescription());
        assertThat(stored.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);
        assertThat(stored.getPriority()).isEqualTo(TaskPriority.LOW);
        assertThat(stored.getDueDate()).isEqualTo(LocalDate.of(2027, 2, 20));
        stored.setTitle("Changed");
        repository.flush();
        assertThat(stored.getCreatedAt()).isCloseTo(createdAt, within(1, ChronoUnit.MICROS));
        assertThat(stored.getUpdatedAt()).isAfter(createdAt);
        entityManager.clear();
        assertThat(repository.findById(id).orElseThrow().getTitle()).isEqualTo("Changed");
        repository.deleteById(id);
        repository.flush();
        assertThat(repository.findById(id)).isEmpty();
    }

    @ParameterizedTest(name = "entity validation: {0}")
    @MethodSource("invalidEntities")
    void entityConstraintsRejectInvalidValuesAtJpaBoundary(String property, Consumer<Task> invalidation) {
        Task task = new Task();
        task.setTitle("Valid title");
        task.setStatus(TaskStatus.TODO);
        task.setPriority(TaskPriority.MEDIUM);
        invalidation.accept(task);
        assertThatThrownBy(() -> repository.saveAndFlush(task))
                .isInstanceOf(ConstraintViolationException.class)
                .satisfies(exception -> assertThat(((ConstraintViolationException) exception)
                        .getConstraintViolations()).anySatisfy(violation ->
                        assertThat(violation.getPropertyPath().toString()).isEqualTo(property)));
    }

    static Stream<Arguments> invalidEntities() {
        return Stream.of(
                Arguments.of("title", (Consumer<Task>) task -> task.setTitle(null)),
                Arguments.of("title", (Consumer<Task>) task -> task.setTitle(" \t")),
                Arguments.of("title", (Consumer<Task>) task -> task.setTitle("a".repeat(151))),
                Arguments.of("status", (Consumer<Task>) task -> task.setStatus(null)),
                Arguments.of("priority", (Consumer<Task>) task -> task.setPriority(null)));
    }
}
