package com.example.project03.auth;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;
import java.util.UUID;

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

import io.restassured.http.ContentType;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class AuthApiIntegrationTests {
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
        jdbc.sql("DELETE FROM app_user").update();
        reset(github);
    }

    @Test
    void signsInAndReadsPersistedUserFromPostgres() {
        var identity = new GithubClient.Identity("integration-user-1", "diver@example.com", "Diver");
        when(github.authenticate("valid-code", VERIFIER, REDIRECT_URI)).thenReturn(identity);

        var response = given().port(port).contentType(ContentType.JSON)
                .body(signInBody("valid-code", VERIFIER, REDIRECT_URI))
                .when().post("/auth/github")
                .then().statusCode(200)
                .body("token_type", equalTo("Bearer"))
                .body("user.email", equalTo(identity.email()))
                .extract().response();

        String token = response.jsonPath().getString("access_token");
        given().port(port).accept(ContentType.JSON).contentType(ContentType.JSON).auth().oauth2(token)
                .when().get("/users/me")
                .then().statusCode(200)
                .body("id", equalTo(response.jsonPath().getString("user.id")))
                .body("email", equalTo(identity.email()));

        Long savedUsers = jdbc.sql("SELECT COUNT(*) FROM app_user WHERE github_id = :githubId")
                .param("githubId", identity.id()).query(Long.class).single();
        org.junit.jupiter.api.Assertions.assertEquals(1L, savedUsers);
    }

    @Test
    void deletesAccountAndCascadesPersonalSightings() {
        String token = signIn("delete-user-1", "Delete Me");
        String userId = jdbc.sql("SELECT id FROM app_user WHERE github_id = :githubId")
                .param("githubId", "delete-user-1").query(String.class).single();
        jdbc.sql("""
                INSERT INTO sighting (id, user_id, species_id, sighting_date, notes)
                VALUES (:id, :user, 'sp-001', :date, 'remove this')
                """).param("id", UUID.randomUUID().toString()).param("user", userId)
                .param("date", java.sql.Date.valueOf(LocalDate.now().minusDays(1))).update();

        given().port(port).auth().oauth2(token)
                .when().delete("/users/me")
                .then().statusCode(204);

        assertEquals(0L, jdbc.sql("SELECT COUNT(*) FROM app_user WHERE id = :id")
                .param("id", userId).query(Long.class).single());
        assertEquals(0L, jdbc.sql("SELECT COUNT(*) FROM sighting WHERE user_id = :id")
                .param("id", userId).query(Long.class).single());
        given().port(port).auth().oauth2(token)
                .when().get("/users/me")
                .then().statusCode(401);
    }

    @Test
    void returnsBadRequestForInvalidPkceVerifier() {
        given().port(port).contentType(ContentType.JSON)
                .body(signInBody("valid-code", "short", REDIRECT_URI))
                .when().post("/auth/github")
                .then().statusCode(400);
    }

    @Test
    void rejectsUnverifiedProviderEmailWithoutCreatingAnAccount() {
        doThrow(new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.UNAUTHORIZED,
                "GitHub sign-in requires a valid code and a verified email."))
                .when(github).authenticate("unverified-code", VERIFIER, REDIRECT_URI);

        given().port(port).contentType(ContentType.JSON)
                .body(signInBody("unverified-code", VERIFIER, REDIRECT_URI))
                .when().post("/auth/github")
                .then().statusCode(401)
                .body("detail", containsString("verified email"));

        Long savedUsers = jdbc.sql("SELECT COUNT(*) FROM app_user").query(Long.class).single();
        org.junit.jupiter.api.Assertions.assertEquals(0L, savedUsers);
    }

    @Test
    void returnsConflictAndProviderWhenEmailBelongsToAnotherProvider() {
        jdbc.sql("""
                INSERT INTO app_user (id, provider, provider_id, email, display_name)
                VALUES ('google-user', 'google', 'google-1', 'shared@example.com', 'Google User')
                """).update();
        var identity = new GithubClient.Identity("github-1", "shared@example.com", "GitHub User");
        when(github.authenticate("duplicate-code", VERIFIER, REDIRECT_URI)).thenReturn(identity);

        given().port(port).contentType(ContentType.JSON)
                .body(signInBody("duplicate-code", VERIFIER, REDIRECT_URI))
                .when().post("/auth/github")
                .then().statusCode(409)
                .contentType(containsString("application/problem+json"))
                .body("type", equalTo("/problems/conflict"))
                .body("detail", equalTo("This email is already registered with Google."));

        Long savedUsers = jdbc.sql("SELECT COUNT(*) FROM app_user").query(Long.class).single();
        org.junit.jupiter.api.Assertions.assertEquals(1L, savedUsers);
    }

    @Test
    void localTestLoginRouteIsUnavailableWithoutLocalProfile() {
        given().port(port).contentType(ContentType.JSON)
                .body("{\"username\":\"testuser\",\"password\":\"tidepool123\"}")
                .when().post("/auth/test")
                .then().statusCode(404);
    }

    @Test
    void returnsUnauthorizedForProfileWithoutBearerToken() {
        given().port(port).accept(ContentType.JSON).contentType(ContentType.JSON)
                .when().get("/users/me")
                .then().statusCode(401);
    }

    @Test
    void rejectsPreflightFromUnapprovedOrigin() {
        given().port(port).accept(ContentType.JSON).contentType(ContentType.JSON)
                .header("Origin", "https://attacker.example")
                .header("Access-Control-Request-Method", "POST")
                .when().options("/auth/github")
                .then().statusCode(403);
    }

    @Test
    void returnsNotFoundForUnknownRouteToAuthenticatedUser() {
        var identity = new GithubClient.Identity("integration-user-404", "notfound@example.com", "Not Found");
        when(github.authenticate("valid-code", VERIFIER, REDIRECT_URI)).thenReturn(identity);
        String token = given().port(port).contentType(ContentType.JSON)
                .body(signInBody("valid-code", VERIFIER, REDIRECT_URI))
                .when().post("/auth/github")
                .then().statusCode(200)
                .extract().path("access_token");

        given().port(port).accept(ContentType.JSON).contentType(ContentType.JSON).auth().oauth2(token)
                .when().get("/route-that-does-not-exist")
                .then().statusCode(404);
    }

    @Test
    void updatesDisplayNameAndKeepsItAfterSigningInAgain() {
        String token = signIn("profile-user-1", "Provider Name");

        given().port(port).auth().oauth2(token).contentType(ContentType.JSON)
                .body("{\"display_name\":\"  Reef Explorer  \"}")
                .when().patch("/users/me")
                .then().statusCode(200)
                .header("Cache-Control", containsString("no-store"))
                .body("display_name", equalTo("Reef Explorer"))
                .body("email", equalTo("profile-user-1@example.com"));

        given().port(port).auth().oauth2(token)
                .when().get("/users/me")
                .then().statusCode(200)
                .body("display_name", equalTo("Reef Explorer"));

        // A later sign-in must not replace the saved name with the provider's name.
        String secondToken = signIn("profile-user-1", "Provider Name");
        given().port(port).auth().oauth2(secondToken)
                .when().get("/users/me")
                .then().statusCode(200)
                .body("display_name", equalTo("Reef Explorer"));
    }

    @Test
    void rejectsInvalidDisplayNameWithoutSaving() {
        String token = signIn("profile-user-2", "Original Name");

        for (String body : new String[] {"{\"display_name\":\"   \"}", "{\"display_name\":\"" + "x".repeat(51) + "\"}",
                "{}", "{\"display_name\":null}"}) {
            given().port(port).auth().oauth2(token).contentType(ContentType.JSON)
                    .body(body)
                    .when().patch("/users/me")
                    .then().statusCode(400)
                    .contentType(containsString("application/problem+json"))
                    .body("type", equalTo("/problems/validation-error"))
                    .body("detail", equalTo("display_name must be 1 to 50 characters."));
        }

        given().port(port).auth().oauth2(token).contentType(ContentType.JSON)
                .body("{\"display_name\":\"" + "y".repeat(50) + "\"}")
                .when().patch("/users/me")
                .then().statusCode(200)
                .body("display_name", equalTo("y".repeat(50)));
    }

    @Test
    void rejectsProfileUpdateWithoutBearerToken() {
        signIn("profile-user-3", "Untouched Name");

        given().port(port).contentType(ContentType.JSON)
                .body("{\"display_name\":\"Changed\"}")
                .when().patch("/users/me")
                .then().statusCode(401);

        assertEquals("Untouched Name", jdbc.sql("SELECT display_name FROM app_user WHERE github_id = :id")
                .param("id", "profile-user-3").query(String.class).single());
    }

    @Test
    void returnsUnauthorizedWhenUpdatingADeletedAccount() {
        String token = signIn("profile-user-4", "Soon Gone");
        given().port(port).auth().oauth2(token).when().delete("/users/me").then().statusCode(204);

        given().port(port).auth().oauth2(token).contentType(ContentType.JSON)
                .body("{\"display_name\":\"Ghost\"}")
                .when().patch("/users/me")
                .then().statusCode(401);
    }

    private static String signInBody(String code, String verifier, String redirectUri) {
        return "{\"code\":\"" + code + "\",\"code_verifier\":\"" + verifier
                + "\",\"redirect_uri\":\"" + redirectUri + "\"}";
    }

    private String signIn(String githubId, String name) {
        var identity = new GithubClient.Identity(githubId, githubId + "@example.com", name);
        when(github.authenticate("valid-code", VERIFIER, REDIRECT_URI)).thenReturn(identity);
        return given().port(port).contentType(ContentType.JSON)
                .body(signInBody("valid-code", VERIFIER, REDIRECT_URI))
                .when().post("/auth/github")
                .then().statusCode(200)
                .extract().path("access_token");
    }
}
