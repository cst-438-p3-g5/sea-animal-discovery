package com.example.project03.admin;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;

import io.restassured.http.ContentType;
import java.time.LocalDate;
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

    @Test
    void adminCanViewASelectedUsersSightings() {
        String adminToken = signIn("sightings-admin", "Sightings Admin");
        String targetToken = signIn("sightings-target", "Sightings Target");
        makeAdmin("sightings-admin@example.com");
        String targetUserId = userId("sightings-target@example.com");
        String sightingId = createSighting(targetToken, "Tide pool note");

        given().port(port).auth().oauth2(adminToken)
                .when().get("/admin/users/" + targetUserId + "/sightings")
                .then().statusCode(200)
                .body("$", hasSize(1))
                .body("[0].id", equalTo(sightingId))
                .body("[0].user_id", equalTo(targetUserId))
                .body("[0].notes", equalTo("Tide pool note"));
    }

    @Test
    void adminCanDeleteOneSelectedSightingWithoutChangingOtherSightings() {
        String adminToken = signIn("delete-sighting-admin", "Delete Sighting Admin");
        String targetToken = signIn("delete-sighting-target", "Delete Sighting Target");
        String otherToken = signIn("delete-sighting-other", "Delete Sighting Other");
        makeAdmin("delete-sighting-admin@example.com");
        String targetUserId = userId("delete-sighting-target@example.com");
        String selectedId = createSighting(targetToken, "Remove this record");
        String remainingTargetId = createSighting(targetToken, "Keep this target record");
        String otherUserSightingId = createSighting(otherToken, "Keep this other user's record");

        given().port(port).auth().oauth2(adminToken)
                .when().delete("/admin/users/" + targetUserId + "/sightings/" + selectedId)
                .then().statusCode(204);

        assertEquals(0L, sightingCount(selectedId));
        assertEquals(1L, sightingCount(remainingTargetId));
        assertEquals(1L, sightingCount(otherUserSightingId));
    }

    @Test
    void adminCanDeleteAUserAndOnlyThatUsersSightings() {
        String adminToken = signIn("delete-user-admin", "Delete User Admin");
        String targetToken = signIn("delete-user-target", "Delete User Target");
        String otherToken = signIn("delete-user-other", "Delete User Other");
        makeAdmin("delete-user-admin@example.com");
        String targetUserId = userId("delete-user-target@example.com");
        String otherUserId = userId("delete-user-other@example.com");
        createSighting(targetToken, "Target note one");
        createSighting(targetToken, "Target note two");
        String otherSightingId = createSighting(otherToken, "Other user's note");

        given().port(port).auth().oauth2(adminToken)
                .when().delete("/admin/users/" + targetUserId)
                .then().statusCode(204);

        assertEquals(0L, userCount(targetUserId));
        assertEquals(0L, sightingCountForUser(targetUserId));
        assertEquals(1L, userCount(otherUserId));
        assertEquals(1L, sightingCount(otherSightingId));
    }

    @Test
    void nonAdminCannotReadOrDeleteAdminDataAndDeniedRequestsChangeNothing() {
        String userToken = signIn("admin-route-user", "Regular User");
        String targetToken = signIn("admin-route-target", "Target User");
        String targetUserId = userId("admin-route-target@example.com");
        String sightingId = createSighting(targetToken, "Must remain unchanged");
        var usersBefore = jdbc.sql("SELECT id, email, role FROM app_user ORDER BY id").query().listOfRows();
        var sightingsBefore = jdbc.sql("SELECT id, user_id, notes FROM sighting ORDER BY id").query().listOfRows();

        given().port(port).auth().oauth2(userToken)
                .when().get("/admin/users")
                .then().statusCode(403);
        given().port(port).auth().oauth2(userToken)
                .when().get("/admin/users/" + targetUserId + "/sightings")
                .then().statusCode(403);
        given().port(port).auth().oauth2(userToken)
                .when().delete("/admin/users/" + targetUserId + "/sightings/" + sightingId)
                .then().statusCode(403);
        given().port(port).auth().oauth2(userToken)
                .when().delete("/admin/users/" + targetUserId)
                .then().statusCode(403);

        assertEquals(usersBefore, jdbc.sql("SELECT id, email, role FROM app_user ORDER BY id").query().listOfRows());
        assertEquals(sightingsBefore,
                jdbc.sql("SELECT id, user_id, notes FROM sighting ORDER BY id").query().listOfRows());
    }

    @Test
    void deletingAnUnknownUserSightingDoesNotDeleteAnotherUsersRecord() {
        String adminToken = signIn("wrong-parent-admin", "Wrong Parent Admin");
        String ownerToken = signIn("wrong-parent-owner", "Wrong Parent Owner");
        String otherToken = signIn("wrong-parent-other", "Wrong Parent Other");
        makeAdmin("wrong-parent-admin@example.com");
        String otherUserId = userId("wrong-parent-other@example.com");
        String ownerSightingId = createSighting(ownerToken, "Keep this record");

        given().port(port).auth().oauth2(adminToken)
                .when().delete("/admin/users/" + otherUserId + "/sightings/" + ownerSightingId)
                .then().statusCode(404);

        assertEquals(1L, sightingCount(ownerSightingId));
    }

    private void makeAdmin(String email) {
        jdbc.sql("UPDATE app_user SET role = 'admin' WHERE email = :email").param("email", email).update();
    }

    private String userId(String email) {
        return jdbc.sql("SELECT id FROM app_user WHERE email = :email").param("email", email)
                .query(String.class).single();
    }

    private long userCount(String id) {
        return jdbc.sql("SELECT COUNT(*) FROM app_user WHERE id = :id").param("id", id)
                .query(Long.class).single();
    }

    private long sightingCount(String id) {
        return jdbc.sql("SELECT COUNT(*) FROM sighting WHERE id = :id").param("id", id)
                .query(Long.class).single();
    }

    private long sightingCountForUser(String userId) {
        return jdbc.sql("SELECT COUNT(*) FROM sighting WHERE user_id = :userId").param("userId", userId)
                .query(Long.class).single();
    }

    private String createSighting(String token, String notes) {
        return given().port(port).auth().oauth2(token).contentType(ContentType.JSON)
                .body(Map.of("species_id", "sp-001", "sighting_date", LocalDate.now().minusDays(1).toString(),
                        "notes", notes))
                .when().post("/sightings")
                .then().statusCode(201)
                .extract().path("id");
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
