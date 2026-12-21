package com.associago.config;

import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

/** B-23 / ADR-002: every SQLite connection runs with WAL, busy timeout and foreign keys. */
class SqlitePragmaTests {

    @Test
    void connectionsUseWalBusyTimeoutAndForeignKeys(@TempDir Path dir) {
        try (HikariDataSource dataSource = new HikariDataSource(
                DynamicDataSourceConfig.sqliteConfig("jdbc:sqlite:" + dir.resolve("pragma.db")))) {
            JdbcTemplate jdbc = new JdbcTemplate(dataSource);
            assertThat(jdbc.queryForObject("PRAGMA journal_mode", String.class)).isEqualToIgnoringCase("wal");
            assertThat(jdbc.queryForObject("PRAGMA busy_timeout", Integer.class)).isEqualTo(5000);
            assertThat(jdbc.queryForObject("PRAGMA foreign_keys", Integer.class)).isEqualTo(1);
            assertThat(jdbc.queryForObject("PRAGMA synchronous", Integer.class)).isEqualTo(1); // NORMAL
        }
    }
}
