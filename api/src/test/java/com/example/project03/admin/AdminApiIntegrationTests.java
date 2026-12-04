package com.example.project03.admin;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;

import io.restassured.http.ContentType;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import com.example.project03.auth.GithubClient;

/** Verifies that admin-only actions are enforced on the server against PostgreSQL. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class AdminApiIntegrationTests {
    private static final String REDIRECT_URI = "http://localhost:8081";
    private static final String VERIFIER = "v".repeat(43);

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17-alpine");

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcClient jdbc;

    @MockitoBean
    private GithubClient github;

    @DynamicPropertySource
    static void configurePostgres(DynamicPropertyRegistry properties) {
        properties.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        properties.add("spring.datasource.username", POSTGRES::getUsername);
        properties.add("spring.datasource.password", POSTGRES::getPassword);
        properties.add("spring.datasource.driver-class-name", POSTGRES::getDriverClassName);
    }

    @BeforeEach
    void resetDatabaseAndProviderMock() {
        jdbc.sql("DELETE FROM sighting").update();
        jdbc.sql("DELETE FROM app_user").update();
        org.mockito.Mockito.reset(github);
    }

    @Test
    void newAccountsDefaultToUserRole() {
        signIn("default-role", "Default Role");
        String role = jdbc.sql("SELECT role FROM app_user WHERE email = 'default-role@example.com'")
                .query(String.class).single();
        assertEquals("user", role);
    }

    @Test
    void adminCanListUsersWithRoles() {
        String adminToken = signIn("admin-one", "Admin One");
        signIn("regular-one", "Regular One");
        makeAdmin("admin-one@example.com");

        given().port(port).auth().oauth2(adminToken)
                .when().get("/admin/users")
                .then().statusCode(200)
                .body("$", hasSize(2))
                .body("[0].email", equalTo("admin-one@example.com"))
                .body("[0].role", equalTo("admin"))
                .body("[1].email", equalTo("regular-one@example.com"))
                .body("[1].role", equalTo("user"));
    }

    @Test
    void nonAdminIsDeniedWith403AndNothingChanges() {
        String userToken = signIn("regular-two", "Regular Two");
        signIn("other-user", "Other User");
        var before = jdbc.sql("SELECT email, role FROM app_user ORDER BY email").query().listOfRows();

        given().port(port).auth().oauth2(userToken)
                .when().get("/admin/users")
                .then().statusCode(403)
                .body("title", equalTo("Forbidden"))
                .body("type", equalTo("/problems/forbidden"))
                .body("detail", equalTo("Administrator access is required."));

        var after = jdbc.sql("SELECT email, role FROM app_user ORDER BY email").query().listOfRows();
        assertEquals(before, after);
    }

    @Test
    void requestWithoutTokenIsRejectedWith401() {
        given().port(port)
                .when().get("/admin/users")
                .then().statusCode(401);
    }

    @Test
    void roleIsReadFromTheDatabaseOnEveryRequest() {
        String token = signIn("demoted-admin", "Demoted Admin");
        makeAdmin("demoted-admin@example.com");
        given().port(port).auth().oauth2(token).when().get("/admin/users").then().statusCode(200);

        jdbc.sql("UPDATE app_user SET role = 'user' WHERE email = 'demoted-admin@example.com'").update();

        given().port(port).auth().oauth2(token).when().get("/admin/users").then().statusCode(403);
    }

    private void makeAdmin(String email) {
        jdbc.sql("UPDATE app_user SET role = 'admin' WHERE email = :email").param("email", email).update();
    }

    private String signIn(String githubId, String name) {
        var identity = new GithubClient.Identity(githubId, githubId + "@example.com", name);
        org.mockito.Mockito.when(github.authenticate("valid-code", VERIFIER, REDIRECT_URI)).thenReturn(identity);
        return given().port(port).contentType(ContentType.JSON)
                .body(Map.of("code", "valid-code", "code_verifier", VERIFIER, "redirect_uri", REDIRECT_URI))
                .when().post("/auth/github")
                .then().statusCode(200)
                .extract().path("access_token");
    }
}
