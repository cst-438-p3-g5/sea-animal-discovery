package com.example.project03.sighting;

import java.sql.Date;
import java.time.LocalDate;
import java.util.Optional;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Persists sightings linked to an app user and a catalog species. */
@Repository
public class SightingRepository {
    private final JdbcClient jdbc;

    public SightingRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Sighting create(String userId, String speciesId, LocalDate date, String notes) {
        String id = UUID.randomUUID().toString();
        jdbc.sql("""
                INSERT INTO sighting (id, user_id, species_id, sighting_date, notes)
                VALUES (:id, :user, :species, :date, :notes)
                """).param("id", id).param("user", userId).param("species", speciesId)
                .param("date", Date.valueOf(date)).param("notes", notes).update();
        return new Sighting(id, userId, speciesId, date, notes);
    }

    public Optional<Sighting> findById(String id) {
        return jdbc.sql("""
                SELECT id, user_id, species_id, sighting_date, notes
                FROM sighting WHERE id = :id
                """).param("id", id).query((rs, rowNum) -> new Sighting(
                        rs.getString("id"), rs.getString("user_id"), rs.getString("species_id"),
                        rs.getDate("sighting_date").toLocalDate(), rs.getString("notes"))).optional();
    }

    public List<Sighting> findByUserId(String userId) {
        return jdbc.sql("""
                SELECT id, user_id, species_id, sighting_date, notes
                FROM sighting WHERE user_id = :user
                ORDER BY sighting_date DESC, id DESC
                """).param("user", userId).query((rs, rowNum) -> new Sighting(
                        rs.getString("id"), rs.getString("user_id"), rs.getString("species_id"),
                        rs.getDate("sighting_date").toLocalDate(), rs.getString("notes"))).list();
    }

    public Sighting update(String id, LocalDate date, String notes) {
        jdbc.sql("""
                UPDATE sighting SET sighting_date = :date, notes = :notes WHERE id = :id
                """).param("id", id).param("date", Date.valueOf(date)).param("notes", notes).update();
        return findById(id).orElseThrow();
    }

    public void delete(String id) {
        jdbc.sql("DELETE FROM sighting WHERE id = :id").param("id", id).update();
    }

    public int deleteByIdAndUserId(String id, String userId) {
        return jdbc.sql("DELETE FROM sighting WHERE id = :id AND user_id = :user")
                .param("id", id).param("user", userId).update();
    }

    /** JSON names match docs/openapi.yaml. */
    public record Sighting(String id, String user_id, String species_id,
                           LocalDate sighting_date, String notes) {}
}
