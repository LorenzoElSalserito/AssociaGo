package com.associago.security.account;

import com.associago.assistant.AssistantTokens;
import com.associago.compliance.AuditService;
import com.associago.security.account.dto.AccountCreateDTO;
import com.associago.security.account.dto.AccountUpdateDTO;
import com.associago.shared.i18n.LocalizedException;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Named accounts of an association (B-15, TRD-SEC-005/006): creation, role, deactivation, passwords.
 * Every association keeps at least one active administrator.
 */
@Service
public class AccountService {

    public static final int MIN_PASSWORD_LENGTH = 10;
    private static final Pattern USERNAME = Pattern.compile("[a-z0-9][a-z0-9._-]{2,63}");

    private final AppAccountRepository accounts;
    private final PasswordEncoder encoder;
    private final AccountSessions sessions;
    private final AuditService audit;
    private final AssistantTokens assistantTokens;
    // Compared against when the username does not exist, so a wrong name takes as long as a wrong password.
    private final String dummyHash;

    public AccountService(AppAccountRepository accounts, PasswordEncoder encoder, AccountSessions sessions,
                          AuditService audit, AssistantTokens assistantTokens) {
        this.accounts = accounts;
        this.encoder = encoder;
        this.sessions = sessions;
        this.audit = audit;
        this.assistantTokens = assistantTokens;
        this.dummyHash = encoder.encode("not-an-account-password");
    }

    public static String normalizeUsername(String username) {
        return username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional(readOnly = true)
    public List<AppAccount> list(Long associationId) {
        return accounts.findByAssociationIdOrderByDisplayNameAscIdAsc(associationId);
    }

    @Transactional(readOnly = true)
    public boolean hasAccounts(Long associationId) {
        return accounts.existsByAssociationId(associationId);
    }

    /** The active account matching the credentials, or 401 with one message for every kind of mistake. */
    @Transactional(readOnly = true)
    public AppAccount authenticate(Long associationId, String username, String password) {
        AppAccount account = accounts.findByAssociationIdAndUsername(associationId, normalizeUsername(username))
                .orElse(null);
        boolean matches = encoder.matches(password == null ? "" : password,
                account == null ? dummyHash : account.getPasswordHash());
        if (account == null || !matches || !account.isActive()) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "auth.invalidCredentials");
        }
        return account;
    }

    @Transactional
    public void recordLogin(AppAccount account) {
        AppAccount managed = accounts.findById(account.getId()).orElseThrow();
        managed.setLastLoginAt(now());
        accounts.save(managed);
    }

    /** The first administrator of an association that has none yet (new association or migration). */
    @Transactional
    public AppAccount createFirstAdmin(Long associationId, String username, String displayName, String password) {
        if (accounts.existsByAssociationId(associationId)) {
            throw new AuthException(HttpStatus.CONFLICT, "account.alreadySetUp");
        }
        AppAccount account = build(associationId, username, displayName, AccountRole.ADMIN, password);
        account.setMustChangePassword(false);
        AppAccount saved = accounts.save(account);
        audit.recordAs(saved.getId(), saved.getDisplayName(), associationId, "ACCOUNT_SETUP", "AppAccount", saved.getId(),
                saved.getUsername());
        return saved;
    }

    @Transactional
    public AppAccount create(Long associationId, AccountCreateDTO dto) {
        AppAccount account = build(associationId, dto.username(), dto.displayName(),
                dto.role() == null ? AccountRole.READ_ONLY : dto.role(), dto.password());
        account.setMustChangePassword(true);
        AppAccount saved = accounts.save(account);
        audit.record(associationId, "ACCOUNT_CREATE", "AppAccount", saved.getId(),
                saved.getUsername() + " " + saved.getRole());
        return saved;
    }

    @Transactional
    public AppAccount update(Long associationId, Long id, AccountUpdateDTO dto) {
        AppAccount account = owned(associationId, id);
        boolean loseAdmin = account.getRole() == AccountRole.ADMIN && account.isActive()
                && ((dto.role() != null && dto.role() != AccountRole.ADMIN) || Boolean.FALSE.equals(dto.active()));
        if (loseAdmin && accounts.countByAssociationIdAndRoleAndActiveTrue(associationId, AccountRole.ADMIN) <= 1) {
            throw new LocalizedException("account.lastAdmin");
        }
        if (dto.displayName() != null) {
            account.setDisplayName(displayName(dto.displayName()));
        }
        if (dto.role() != null) {
            account.setRole(dto.role());
        }
        if (dto.active() != null) {
            account.setActive(dto.active());
        }
        account.setUpdatedAt(now());
        AppAccount saved = accounts.save(account);
        if (saved.isActive()) {
            sessions.refresh(saved);
        } else {
            sessions.closeAccount(saved.getId());
            assistantTokens.revokeAll(saved.getId(), now());
        }
        audit.record(associationId, "ACCOUNT_UPDATE", "AppAccount", saved.getId(),
                saved.getUsername() + " " + saved.getRole() + (saved.isActive() ? "" : " inactive"));
        return saved;
    }

    /** An administrator sets a new password; the person must change it at the next sign-in. */
    @Transactional
    public AppAccount resetPassword(Long associationId, Long id, String password) {
        AppAccount account = owned(associationId, id);
        account.setPasswordHash(encoder.encode(checkPassword(password)));
        account.setMustChangePassword(true);
        account.setUpdatedAt(now());
        AppAccount saved = accounts.save(account);
        sessions.closeAccount(saved.getId());
        assistantTokens.revokeAll(saved.getId(), now());
        audit.record(associationId, "ACCOUNT_PASSWORD_RESET", "AppAccount", saved.getId(), saved.getUsername());
        return saved;
    }

    /** A person's own new password, after giving the current one again. */
    @Transactional
    public AppAccount changeOwnPassword(Long accountId, String currentPassword, String newPassword) {
        AppAccount account = accounts.findById(accountId).orElseThrow(
                () -> new AuthException(HttpStatus.UNAUTHORIZED, "auth.sessionExpired"));
        if (!encoder.matches(currentPassword == null ? "" : currentPassword, account.getPasswordHash())) {
            throw new LocalizedException("account.currentPasswordWrong");
        }
        if (encoder.matches(checkPassword(newPassword), account.getPasswordHash())) {
            throw new LocalizedException("account.passwordUnchanged");
        }
        account.setPasswordHash(encoder.encode(newPassword));
        account.setMustChangePassword(false);
        account.setUpdatedAt(now());
        AppAccount saved = accounts.save(account);
        assistantTokens.revokeAll(saved.getId(), now());
        audit.record(saved.getAssociationId(), "PASSWORD_CHANGE", "AppAccount", saved.getId(), saved.getUsername());
        return saved;
    }

    /** Recovery with the association's tax code (TRD-SEC-007): a new password for one of its administrators. */
    @Transactional
    public AppAccount recoverAdmin(Long associationId, String username, String password) {
        AppAccount account = accounts.findByAssociationIdAndUsername(associationId, normalizeUsername(username))
                .filter(found -> found.getRole() == AccountRole.ADMIN)
                .orElseThrow(() -> new LocalizedException("account.recoveryAdminNotFound"));
        account.setPasswordHash(encoder.encode(checkPassword(password)));
        account.setMustChangePassword(false);
        account.setActive(true);
        account.setUpdatedAt(now());
        AppAccount saved = accounts.save(account);
        sessions.closeAccount(saved.getId());
        assistantTokens.revokeAll(saved.getId(), now());
        audit.recordAs(saved.getId(), saved.getDisplayName(), associationId, "ACCOUNT_RECOVERY", "AppAccount", saved.getId(),
                saved.getUsername());
        return saved;
    }

    @Transactional(readOnly = true)
    public List<String> adminUsernames(Long associationId) {
        return accounts.findByAssociationIdOrderByDisplayNameAscIdAsc(associationId).stream()
                .filter(account -> account.getRole() == AccountRole.ADMIN)
                .map(AppAccount::getUsername)
                .toList();
    }

    private AppAccount owned(Long associationId, Long id) {
        return accounts.findById(id)
                .filter(account -> account.getAssociationId().equals(associationId))
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("AppAccount " + id));
    }

    private AppAccount build(Long associationId, String username, String displayName, AccountRole role,
                          String password) {
        String normalized = normalizeUsername(username);
        if (!USERNAME.matcher(normalized).matches()) {
            throw new LocalizedException("account.usernameInvalid");
        }
        if (accounts.findByAssociationIdAndUsername(associationId, normalized).isPresent()) {
            throw new LocalizedException("account.usernameTaken", normalized);
        }
        AppAccount account = new AppAccount();
        account.setAssociationId(associationId);
        account.setUsername(normalized);
        account.setDisplayName(displayName(displayName));
        account.setRole(role);
        account.setPasswordHash(encoder.encode(checkPassword(password)));
        account.setActive(true);
        account.setCreatedAt(now());
        return account;
    }

    private static String displayName(String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isEmpty() || trimmed.length() > 200) {
            throw new LocalizedException("account.nameRequired");
        }
        return trimmed;
    }

    static String checkPassword(String password) {
        if (password == null || password.length() < MIN_PASSWORD_LENGTH) {
            throw new LocalizedException("account.passwordTooShort", MIN_PASSWORD_LENGTH);
        }
        return password;
    }

    private static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }
}
