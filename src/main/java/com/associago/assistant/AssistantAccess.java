package com.associago.assistant;

import com.associago.assistant.dto.AssistantSettingsDTO;
import com.associago.assistant.dto.AssistantStatusDTO;
import com.associago.assistant.dto.AssistantTokenCreateDTO;
import com.associago.assistant.dto.AssistantTokenCreatedDTO;
import com.associago.assistant.dto.AssistantTokenDTO;
import com.associago.compliance.AuditService;
import com.associago.security.account.AccountPrincipal;
import com.associago.security.account.AccountRole;
import com.associago.shared.i18n.LocalizedException;
import jakarta.persistence.EntityNotFoundException;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * What an association allows to AI assistants and the personal tokens of its accounts (ADR-020 §2). Off until an
 * administrator turns it on; every change is in the activity log.
 */
@Service
public class AssistantAccess {

    static final String PREFIX = "ago_";
    static final int MAX_TOKENS = 20;
    static final Set<Integer> DAYS = Set.of(7, 30, 90, 365);

    private record Settings(boolean enabled, boolean peopleAllowed) {
        static final Settings OFF = new Settings(false, false);
    }

    private final AssistantTokens tokens;
    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final SecureRandom random = new SecureRandom();

    public AssistantAccess(AssistantTokens tokens, JdbcTemplate jdbc, AuditService audit) {
        this.tokens = tokens;
        this.jdbc = jdbc;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public AssistantStatusDTO status(AccountPrincipal account) {
        Settings settings = settings(account.associationId());
        List<AssistantTokenDTO> own = tokens.active(account.accountId(), now()).stream().map(AssistantTokenDTO::of).toList();
        return new AssistantStatusDTO(settings.enabled(), settings.peopleAllowed(), account.role() == AccountRole.ADMIN,
                AssistantScope.allowed(account.role(), settings.peopleAllowed()), own);
    }

    /** Turning assistants off also withdraws the consent to data about people: turning them on asks for it again. */
    @Transactional
    public AssistantStatusDTO update(AccountPrincipal admin, AssistantSettingsDTO dto) {
        Settings next = new Settings(dto.enabled(), dto.enabled() && dto.peopleAllowed());
        if (!next.equals(settings(admin.associationId()))) {
            Timestamp now = Timestamp.valueOf(now());
            int updated = jdbc.update("UPDATE association_assistant_settings SET enabled = ?, people_allowed = ?, updated_by = ?,"
                    + " updated_at = ? WHERE association_id = ?", next.enabled(), next.peopleAllowed(), admin.accountId(), now,
                    admin.associationId());
            if (updated == 0) {
                jdbc.update("INSERT INTO association_assistant_settings (enabled, people_allowed, updated_by, updated_at,"
                        + " association_id) VALUES (?, ?, ?, ?, ?)", next.enabled(), next.peopleAllowed(), admin.accountId(), now,
                        admin.associationId());
            }
            audit.record(admin.associationId(), "AI_SETTINGS", "AssistantSettings", admin.associationId(),
                    "enabled=" + next.enabled() + ", people=" + next.peopleAllowed());
        }
        return status(admin);
    }

    @Transactional
    public AssistantTokenCreatedDTO create(AccountPrincipal account, AssistantTokenCreateDTO dto) {
        Settings settings = settings(account.associationId());
        if (!settings.enabled()) {
            throw new LocalizedException("assistant.off");
        }
        if (!DAYS.contains(dto.days())) {
            throw new LocalizedException("assistant.durationInvalid");
        }
        if (!AssistantScope.allowed(account.role(), settings.peopleAllowed()).containsAll(dto.scopes())) {
            throw new LocalizedException("assistant.scopeNotAllowed");
        }
        LocalDateTime now = now();
        if (tokens.active(account.accountId(), now).size() >= MAX_TOKENS) {
            throw new LocalizedException("assistant.tooManyTokens", MAX_TOKENS);
        }
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String raw = PREFIX + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String name = dto.name().trim();
        long id = tokens.insert(account.accountId(), name, raw, dto.scopes(), now, now.plusDays(dto.days()));
        audit.record(account.associationId(), "AI_TOKEN_CREATED", "AssistantToken", id, name);
        return new AssistantTokenCreatedDTO(raw, AssistantTokenDTO.of(tokens.active(account.accountId(), id, now).orElseThrow()));
    }

    /** Only the account that created a token revokes it; anyone else's does not exist for them. */
    @Transactional
    public void revoke(AccountPrincipal account, long id) {
        LocalDateTime now = now();
        AssistantToken token = tokens.active(account.accountId(), id, now)
                .orElseThrow(() -> new EntityNotFoundException("AssistantToken " + id));
        tokens.revoke(id, now);
        audit.record(account.associationId(), "AI_TOKEN_REVOKED", "AssistantToken", id, token.name());
    }

    private Settings settings(long associationId) {
        return jdbc.query("SELECT enabled, people_allowed FROM association_assistant_settings WHERE association_id = ?",
                rs -> rs.next() ? new Settings(rs.getBoolean(1), rs.getBoolean(2)) : Settings.OFF, associationId);
    }

    static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC).withNano(0);
    }
}
