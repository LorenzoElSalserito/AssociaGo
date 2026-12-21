package com.associago.security;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.association.mapper.AssociationMapper;
import com.associago.compliance.AuditService;
import com.associago.security.account.AppAccount;
import com.associago.security.account.AccountPrincipal;
import com.associago.security.account.AccountService;
import com.associago.security.account.AccountSessions;
import com.associago.security.account.AuthException;
import com.associago.security.account.LoginThrottle;
import com.associago.security.account.RememberTokens;
import com.associago.security.account.dto.AccountDTO;
import com.associago.security.account.dto.PasswordChangeDTO;
import com.associago.security.dto.AuthRecoveryAssociationDTO;
import com.associago.security.dto.PasswordResetRequest;
import com.associago.shared.i18n.LocalizedException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Sign-in with named accounts (B-15, TRD-SEC-005…009). An association created by an earlier version has
 * no accounts yet: its old single password opens only the setup of its first administrator
 * (mandatory migration), after which it no longer signs anyone in.
 */
@RestController
@RequestMapping({"/api/auth", "/api/v1/auth"})
public class AuthController {

    private final AssociationService associationService;
    private final AccountService accounts;
    private final AccountSessions sessions;
    private final RememberTokens rememberTokens;
    private final LoginThrottle throttle;
    private final AuditService audit;

    public AuthController(AssociationService associationService, AccountService accounts, AccountSessions sessions,
                          RememberTokens rememberTokens, LoginThrottle throttle, AuditService audit) {
        this.associationService = associationService;
        this.accounts = accounts;
        this.sessions = sessions;
        this.rememberTokens = rememberTokens;
        this.throttle = throttle;
        this.audit = audit;
    }

    /** The associations that can be opened, for the sign-in page; whether each already has accounts. */
    @GetMapping("/associations")
    public List<Map<String, Object>> associations() {
        return associationService.findAll(false).stream().map(association -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", association.getId());
            row.put("name", association.getName());
            row.put("email", association.getEmail());
            row.put("type", association.getType());
            row.put("accountsReady", accounts.hasAccounts(association.getId()));
            return row;
        }).toList();
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest request) {
        Association association = openable(request.associationId);
        String username = AccountService.normalizeUsername(request.username);
        throttle.check(association.getId(), username);
        if (!accounts.hasAccounts(association.getId())) {
            return legacyLogin(association, request);
        }
        AppAccount account;
        try {
            account = accounts.authenticate(association.getId(), username, request.password);
        } catch (AuthException e) {
            throttle.failed(association.getId(), username);
            audit.log(association.getId(), null, "LOGIN_FAILED", "AppAccount", null, username);
            throw e;
        }
        throttle.succeeded(association.getId(), username);
        return ResponseEntity.ok(signIn(association, account, request.remember));
    }

    /** First administrator of an association that only had the old single password (or a new one). */
    @PostMapping("/setup-account")
    public ResponseEntity<Map<String, Object>> setupAccount(@RequestBody SetupRequest request) {
        Long associationId = sessions.consumeSetup(request.setupToken)
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "auth.setupExpired"));
        Association association = openable(associationId);
        AppAccount account = accounts.createFirstAdmin(associationId, request.username, request.displayName,
                request.password);
        return ResponseEntity.ok(signIn(association, account, request.remember));
    }

    /** "Keep me signed in": a remembered token opens a new session. */
    @PostMapping("/resume")
    public ResponseEntity<Map<String, Object>> resume(@RequestBody ResumeRequest request) {
        AppAccount account = rememberTokens.redeem(request.rememberToken)
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "auth.sessionExpired"));
        Association association = openable(account.getAssociationId());
        Map<String, Object> body = signIn(association, account, false);
        body.put("rememberToken", request.rememberToken);
        return ResponseEntity.ok(body);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(
            @RequestHeader(value = AccountSessions.HEADER, required = false) String token,
            @RequestBody(required = false) ResumeRequest request) {
        sessions.resolve(token).ifPresent(principal ->
                audit.log(principal.associationId(), null, "LOGOUT", "AppAccount", principal.accountId(),
                        principal.username()));
        sessions.close(token);
        if (request != null) {
            rememberTokens.revoke(request.rememberToken);
        }
        return ResponseEntity.ok(Map.of("message", "Logged out"));
    }

    /** The signed-in account. */
    @GetMapping({"/me", "/check"})
    public Map<String, Object> me() {
        AccountPrincipal principal = CurrentAccount.required();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("authenticated", true);
        body.put("account", principal);
        return body;
    }

    @PostMapping("/change-password")
    public AccountDTO changePassword(@RequestBody PasswordChangeDTO request) {
        AccountPrincipal principal = CurrentAccount.required();
        AppAccount account = accounts.changeOwnPassword(principal.accountId(), request.currentPassword(),
                request.newPassword());
        rememberTokens.revokeAll(account.getId());
        return AccountDTO.of(account);
    }

    @GetMapping("/recovery/associations")
    public List<AuthRecoveryAssociationDTO> getRecoverableAssociations() {
        return associationService.findRecoverableAssociations();
    }

    /** After the tax code, the administrators whose password can be set again. */
    @PostMapping("/recovery/admins")
    public Map<String, Object> recoveryAdmins(@RequestBody PasswordResetRequest request) {
        checkTaxCode(request.associationId(), request.fiscalCode());
        return Map.of("accountsReady", accounts.hasAccounts(request.associationId()),
                "admins", accounts.adminUsernames(request.associationId()));
    }

    @PostMapping("/recovery/reset-password")
    public ResponseEntity<Map<String, Object>> resetPassword(@RequestBody PasswordResetRequest request) {
        checkTaxCode(request.associationId(), request.fiscalCode());
        Association association = openable(request.associationId());
        Map<String, Object> body = new LinkedHashMap<>();
        if (accounts.hasAccounts(association.getId())) {
            AppAccount account = accounts.recoverAdmin(association.getId(), request.username(), request.newPassword());
            rememberTokens.revokeAll(account.getId());
            body.put("username", account.getUsername());
        } else {
            try {
                associationService.resetPasswordWithFiscalCode(association.getId(), request.fiscalCode(),
                        request.newPassword());
            } catch (LocalizedException e) {
                throw e;
            } catch (IllegalArgumentException e) {
                throw new LocalizedException("auth.passwordMinLength");
            }
            audit.log(association.getId(), null, "ACCOUNT_RECOVERY", "Association", association.getId(), null);
        }
        throttle.succeeded(association.getId(), "recovery");
        body.put("message", "Password reset successful");
        body.put("association", AssociationMapper.toDTO(association));
        return ResponseEntity.ok(body);
    }

    private void checkTaxCode(Long associationId, String fiscalCode) {
        if (associationId == null) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "auth.recoveryCodeWrong");
        }
        throttle.check(associationId, "recovery");
        if (!associationService.taxCodeMatches(associationId, fiscalCode)) {
            throttle.failed(associationId, "recovery");
            audit.log(associationId, null, "RECOVERY_FAILED", "Association", associationId, null);
            throw new AuthException(HttpStatus.UNAUTHORIZED, "auth.recoveryCodeWrong");
        }
    }

    private ResponseEntity<Map<String, Object>> legacyLogin(Association association, LoginRequest request) {
        if (!associationService.passwordMatches(request.password, association.getPassword())) {
            throttle.failed(association.getId(), "");
            audit.log(association.getId(), null, "LOGIN_FAILED", "Association", association.getId(), null);
            throw new AuthException(HttpStatus.UNAUTHORIZED, "auth.invalidCredentials");
        }
        throttle.succeeded(association.getId(), "");
        associationService.upgradePasswordHash(association.getId(), request.password);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("setupRequired", true);
        body.put("setupToken", sessions.openSetup(association.getId()));
        body.put("association", AssociationMapper.toDTO(association));
        return ResponseEntity.ok(body);
    }

    private Map<String, Object> signIn(Association association, AppAccount account, boolean remember) {
        accounts.recordLogin(account);
        AccountPrincipal principal = AccountPrincipal.of(account);
        audit.logAs(account.getId(), account.getDisplayName(), association.getId(), "LOGIN", "AppAccount", account.getId(),
                account.getUsername());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("sessionToken", sessions.open(principal));
        if (remember) {
            body.put("rememberToken", rememberTokens.issue(account.getId()));
        }
        body.put("account", principal);
        body.put("mustChangePassword", account.isMustChangePassword());
        body.put("association", AssociationMapper.toDTO(association));
        return body;
    }

    /** An association that exists and is not archived (S-03); otherwise the same answer as a wrong password. */
    private Association openable(Long associationId) {
        return associationService.findById(associationId == null ? -1L : associationId)
                .filter(association -> !association.isArchived())
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "auth.invalidCredentials"));
    }

    public static class LoginRequest {
        public Long associationId;
        public String username;
        public String password;
        public boolean remember;
    }

    public static class SetupRequest {
        public String setupToken;
        public String username;
        public String displayName;
        public String password;
        public boolean remember;
    }

    public static class ResumeRequest {
        public String rememberToken;
    }
}
