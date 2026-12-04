package com.example.taskmanager;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SecurityIntegrationTest {
    private static final String CONTEXT = "/task-manager";
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired PasswordEncoder encoder;
    @Autowired UserDetailsService users;

    @Test
    void demoPasswordIsBcryptAndDefaultLoginFormUsesContextPath() throws Exception {
        assertThat(encoder).isInstanceOf(BCryptPasswordEncoder.class);
        String hash = users.loadUserByUsername("admin").getPassword();
        assertThat(hash).isNotEqualTo("admin123").startsWith("$2");
        assertThat(encoder.matches("admin123", hash)).isTrue();
        mvc.perform(get(CONTEXT + "/login").contextPath(CONTEXT))
                .andExpect(status().isOk())
                .andExpect(content().encoding("UTF-8"))
                .andExpect(header().string("Permissions-Policy", "unload=(self)"))
                .andExpect(content().string(containsString("action=\"/task-manager/login\"")))
                .andExpect(content().string(containsString("name=\"_csrf\"")));
    }

    @Test
    void loginRequiresCsrfRejectsWrongPasswordAndEstablishesSession() throws Exception {
        mvc.perform(post("/login").param("username", "admin").param("password", "admin123"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/login").with(csrf()).param("username", "admin").param("password", "wrong"))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/login?error"));
        MockHttpSession session = login();
        mvc.perform(get(CONTEXT + "/api/tasks").contextPath(CONTEXT).session(session))
                .andExpect(status().isOk());
    }

    @Test
    void anonymousApiRequestsReturn401InsteadOfLoginRedirect() throws Exception {
        mvc.perform(get(CONTEXT + "/api/tasks").contextPath(CONTEXT))
                .andExpect(status().isUnauthorized()).andExpect(header().doesNotExist("Location"));
        mvc.perform(get(CONTEXT + "/api/csrf").contextPath(CONTEXT))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(CONTEXT + "/api/tasks").contextPath(CONTEXT)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @MethodSource("protectedResources")
    void anonymousUiAndAssetsRedirectToContextAwareLogin(String path) throws Exception {
        mvc.perform(get(CONTEXT + path).contextPath(CONTEXT))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("http://localhost/task-manager/login"));
    }

    @ParameterizedTest
    @MethodSource("protectedResources")
    void authenticatedUiAndOfflineAssetsAreServedUnderNonRootContext(String path) throws Exception {
        var result = mvc.perform(get(CONTEXT + path).contextPath(CONTEXT).session(login()))
                .andExpect(status().isOk()).andReturn();
        if (!path.equals("/")) {
            assertThat(result.getResponse().getContentAsByteArray()).isNotEmpty();
        }
        if (path.endsWith(".html")) {
            assertThat(result.getResponse().getCharacterEncoding()).isEqualTo("UTF-8");
            assertThat(result.getResponse().getHeader("Permissions-Policy")).isEqualTo("unload=(self)");
        }
    }

    static Stream<String> protectedResources() {
        return Stream.of("/", "/index.html", "/css/app.css", "/js/app.js",
                "/vendor/jquery/jquery.min.js", "/vendor/jquery-ui/jquery-ui.min.js",
                "/vendor/jquery-ui/jquery-ui.min.css", "/vendor/bootstrap/css/bootstrap.min.css",
                "/vendor/bootstrap/js/bootstrap.bundle.min.js", "/vendor/datatables/jquery.dataTables.min.js",
                "/vendor/datatables/dataTables.bootstrap5.min.js", "/vendor/datatables/dataTables.bootstrap5.min.css",
                "/vendor/tinymce/tinymce.min.js", "/vendor/tinymce/themes/silver/theme.min.js",
                "/vendor/tinymce/icons/default/icons.min.js", "/vendor/tinymce/plugins/table/plugin.min.js",
                "/vendor/tinymce/plugins/lists/plugin.min.js", "/vendor/tinymce/plugins/link/plugin.min.js",
                "/vendor/tinymce/plugins/code/plugin.min.js", "/vendor/tinymce/plugins/wordcount/plugin.min.js",
                "/vendor/tinymce/plugins/paste/plugin.min.js",
                "/vendor/tinymce/skins/ui/oxide/skin.min.css", "/vendor/moment/moment.min.js",
                "/vendor/d3/d3.min.js", "/vendor/semantic-ui/label.min.css",
                "/vendor/semantic-ui/statistic.min.css");
    }

    @Test
    void authenticatedMutationsAndLogoutRejectMissingOrInvalidCsrf() throws Exception {
        MockHttpSession session = login();
        String json = mapper.writeValueAsString(TaskApiIntegrationTest.validTask());
        for (String method : new String[]{"POST", "PUT", "DELETE"}) {
            String path = CONTEXT + "/api/tasks" + (method.equals("POST") ? "" : "/1");
            mvc.perform(request(org.springframework.http.HttpMethod.valueOf(method), path)
                            .contextPath(CONTEXT).session(session).contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isForbidden());
            mvc.perform(request(org.springframework.http.HttpMethod.valueOf(method), path)
                            .contextPath(CONTEXT).session(session).with(csrf().useInvalidToken())
                            .contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isForbidden());
        }
        mvc.perform(post(CONTEXT + "/logout").contextPath(CONTEXT).session(session))
                .andExpect(status().isForbidden());
        mvc.perform(post(CONTEXT + "/logout").contextPath(CONTEXT).session(session)
                .with(csrf().useInvalidToken())).andExpect(status().isForbidden());
    }

    @Test
    void sessionCsrfEndpointEnablesCrudAndLogoutWithoutRootRelativeAssumptions() throws Exception {
        MockHttpSession session = login();
        JsonNode csrfToken = mapper.readTree(mvc.perform(get(CONTEXT + "/api/csrf")
                        .contextPath(CONTEXT).session(session)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        String header = csrfToken.path("headerName").asText();
        String token = csrfToken.path("token").asText();
        assertThat(header).isNotBlank();
        assertThat(token).isNotBlank();
        String json = mapper.writeValueAsString(TaskApiIntegrationTest.validTask());
        JsonNode created = mapper.readTree(mvc.perform(post(CONTEXT + "/api/tasks")
                        .contextPath(CONTEXT).session(session).header(header, token)
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location",
                        org.hamcrest.Matchers.startsWith("http://localhost/task-manager/api/tasks/")))
                .andReturn().getResponse().getContentAsString());
        String path = CONTEXT + "/api/tasks/" + created.path("id").asLong();
        mvc.perform(put(path).contextPath(CONTEXT).session(session).header(header, token)
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isOk());
        mvc.perform(delete(path).contextPath(CONTEXT).session(session).header(header, token))
                .andExpect(status().isNoContent());
        mvc.perform(post(CONTEXT + "/logout").contextPath(CONTEXT).session(session).header(header, token))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/task-manager/login"));
        assertThat(session.isInvalid()).isTrue();
        mvc.perform(get(CONTEXT + "/login").contextPath(CONTEXT))
                .andExpect(status().isOk()).andExpect(content().encoding("UTF-8"));
        mvc.perform(get(CONTEXT + "/api/tasks").contextPath(CONTEXT))
                .andExpect(status().isUnauthorized());
    }

    private MockHttpSession login() throws Exception {
        return (MockHttpSession) mvc.perform(post(CONTEXT + "/login").contextPath(CONTEXT).with(csrf())
                        .param("username", "admin").param("password", "admin123"))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/task-manager/"))
                .andReturn().getRequest().getSession(false);
    }
}
