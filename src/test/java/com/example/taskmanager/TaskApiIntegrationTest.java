package com.example.taskmanager;

import com.example.taskmanager.entity.TaskStatus;
import com.example.taskmanager.repository.TaskRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.core.env.Environment;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@WithMockUser(username = "admin")
class TaskApiIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired TaskRepository repository;
    @Autowired Environment environment;

    @Test
    void applicationStartsWithFifteenSeedTasksAndH2() throws Exception {
        assertThat(environment.getProperty("spring.datasource.username")).isEqualTo("test_user");
        assertThat(environment.getProperty("spring.datasource.password")).isEqualTo("test-only-password");
        assertThat(repository.count()).isEqualTo(15);
        mvc.perform(get("/api/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(15)));
    }

    @Test
    void crudPersistsSanitizedContentAndTimestampsWithContextAwareLocation() throws Exception {
        String context = "/task-manager";
        String response = mvc.perform(post(context + "/api/tasks").contextPath(context)
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(validTask())))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location",
                        org.hamcrest.Matchers.startsWith("http://localhost/task-manager/api/tasks/")))
                .andExpect(jsonPath("$.title").value("Integration task"))
                .andExpect(jsonPath("$.status").value("TODO"))
                .andExpect(jsonPath("$.priority").value("HIGH"))
                .andExpect(jsonPath("$.dueDate").value("2027-01-15"))
                .andReturn().getResponse().getContentAsString();
        JsonNode created = mapper.readTree(response);
        long id = created.path("id").asLong();
        LocalDateTime createdAt = LocalDateTime.parse(created.path("createdAt").asText());
        assertThat(LocalDateTime.parse(created.path("updatedAt").asText())).isEqualTo(createdAt);
        assertThat(repository.findById(id)).isPresent();
        mvc.perform(get(context + "/api/tasks/" + id).contextPath(context))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id));

        Map<String, Object> update = validTask();
        update.put("title", "Updated task");
        update.put("status", "DONE");
        update.put("description", "<p>Safe<strong>bold</strong><script>alert(1)</script></p>");
        JsonNode updated = mapper.readTree(mvc.perform(put(context + "/api/tasks/" + id)
                        .contextPath(context).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated task"))
                .andExpect(jsonPath("$.status").value("DONE"))
                .andReturn().getResponse().getContentAsString());
        assertThat(updated.path("description").asText()).contains("<strong>bold</strong>")
                .doesNotContain("<script", "alert(1)");
        assertThat(LocalDateTime.parse(updated.path("createdAt").asText())).isEqualTo(createdAt);
        assertThat(LocalDateTime.parse(updated.path("updatedAt").asText())).isAfterOrEqualTo(createdAt);

        mvc.perform(delete(context + "/api/tasks/" + id).contextPath(context).with(csrf()))
                .andExpect(status().isNoContent()).andExpect(content().string(""));
        mvc.perform(get(context + "/api/tasks/" + id).contextPath(context))
                .andExpect(status().isNotFound());
    }

    @Test
    void missingTaskReturns404ForReadUpdateAndDelete() throws Exception {
        String path = "/api/tasks/9223372036854775807";
        mvc.perform(get(path)).andExpect(status().isNotFound());
        mvc.perform(put(path).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(validTask()))).andExpect(status().isNotFound());
        mvc.perform(delete(path).with(csrf())).andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @MethodSource("invalidTasks")
    void validatesInvalidCreateAndUpdateRequests(Map<String, Object> body) throws Exception {
        long existingId = repository.findAll().getFirst().getId();
        String json = mapper.writeValueAsString(body);
        mvc.perform(post("/api/tasks").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/tasks/" + existingId).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest());
        assertThat(repository.count()).isEqualTo(15);
    }

    static Stream<Map<String, Object>> invalidTasks() {
        return Stream.of(
                invalid("title", ""), invalid("title", " \t\n"),
                invalid("title", null), invalid("title", "a".repeat(151)),
                invalid("description", "x".repeat(100001)),
                invalid("status", null), invalid("priority", null),
                invalid("status", "NOT_A_STATUS"), invalid("priority", "URGENT"),
                invalid("dueDate", "2026-02-30"), invalid("dueDate", "not-a-date"));
    }

    @ParameterizedTest
    @MethodSource("malformedJson")
    void rejectsMalformedJson(String json) throws Exception {
        mvc.perform(post("/api/tasks").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest());
    }

    static Stream<String> malformedJson() {
        return Stream.of("{", "{\"title\":", "[]", "null", "");
    }

    @Test
    void statisticsMatchStoredStatusesAndReflectMutations() throws Exception {
        assertStatistics();
        JsonNode created = mapper.readTree(mvc.perform(post("/api/tasks").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(validTask())))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        assertThat(repository.count()).isEqualTo(16);
        assertStatistics();
        Map<String, Object> update = validTask();
        update.put("status", "DONE");
        String path = "/api/tasks/" + created.path("id").asLong();
        mvc.perform(put(path).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(update))).andExpect(status().isOk());
        assertStatistics();
        mvc.perform(delete(path).with(csrf())).andExpect(status().isNoContent());
        assertThat(repository.count()).isEqualTo(15);
        assertStatistics();
    }

    @ParameterizedTest
    @MethodSource("maliciousDescriptions")
    void serverSanitizesMaliciousDescriptionsBeforeStorageAndReadback(String html) throws Exception {
        Map<String, Object> body = validTask();
        body.put("description", html);
        JsonNode created = mapper.readTree(mvc.perform(post("/api/tasks").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(body)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String safe = created.path("description").asText();
        assertThat(safe).doesNotContainIgnoringCase("<script", "onerror", "onclick", "onload",
                "javascript:", "data:", "<svg", "<iframe", "<object", "style=");
        assertThat(repository.findById(created.path("id").asLong()).orElseThrow().getDescription())
                .isEqualTo(safe);
        mvc.perform(get("/api/tasks/" + created.path("id").asLong()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.description").value(safe));
    }

    static Stream<String> maliciousDescriptions() {
        return Stream.of(
                "<p onclick='alert(1)'>Hello<script>alert(1)</script></p>",
                "<img src=x onerror=alert(1)><p>safe</p>",
                "<a href='javascript:alert(1)'>unsafe</a>",
                "<a href='jav&#x61;script:alert(1)'>encoded</a>",
                "<a href='data:text/html,test'>unsafe</a>",
                "<svg onload='alert(1)'></svg><iframe srcdoc='test'></iframe>",
                "<object data='data:text/html,test'></object><p style='color:red'>text</p>");
    }

    @Test
    void acceptsTitleBoundaryAndOptionalNullDescriptionAndDate() throws Exception {
        Map<String, Object> body = validTask();
        body.put("title", "a".repeat(150));
        body.put("description", null);
        body.put("dueDate", null);
        mvc.perform(post("/api/tasks").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("a".repeat(150)))
                .andExpect(jsonPath("$.description").value(""))
                .andExpect(jsonPath("$.dueDate").isEmpty());
    }

    private void assertStatistics() throws Exception {
        JsonNode counts = mapper.readTree(mvc.perform(get("/api/tasks/statistics"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(counts.path("total").asLong()).isEqualTo(repository.count());
        long sum = 0;
        for (TaskStatus status : TaskStatus.values()) {
            long expected = repository.findAll().stream().filter(task -> task.getStatus() == status).count();
            assertThat(counts.path(status.name()).asLong()).isEqualTo(expected);
            sum += counts.path(status.name()).asLong();
        }
        assertThat(sum).isEqualTo(counts.path("total").asLong());
    }

    static Map<String, Object> validTask() {
        Map<String, Object> task = new LinkedHashMap<>();
        task.put("title", "Integration task");
        task.put("description", "<p>Safe <strong>rich text</strong></p>");
        task.put("status", "TODO");
        task.put("priority", "HIGH");
        task.put("dueDate", "2027-01-15");
        return task;
    }

    private static Map<String, Object> invalid(String property, Object value) {
        Map<String, Object> task = validTask();
        task.put(property, value);
        return task;
    }
}
