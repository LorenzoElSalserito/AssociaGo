package com.associago.security.access;

import com.associago.security.account.AccountRole;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Who may do what (B-15, TRD-SEC-004): every API path belongs to one {@link Area}; an area names the roles
 * that may read it and those that may change it. Paths are matched without the {@code /api} or
 * {@code /api/v1} prefix, the first matching rule wins, and a path no rule knows is refused.
 */
public final class AccessPolicy {

    /** The parts of the app, with the roles that read and those that write. */
    public enum Area {
        /** Open without signing in: sign-in, recovery, the first association. */
        PUBLIC(AccountRole.ALL, AccountRole.ALL),
        /** Only the app's own main process (per-launch token, no session): shutdown. */
        MAIN_PROCESS(Set.of(), Set.of()),
        /** The paired app of the suite (its own token, SuiteTokenFilter; no session): the suite API. */
        PEER(Set.of(), Set.of()),
        /** An AI assistant with a personal token (LocalApiFilter; no session): the local API. */
        ASSISTANT(Set.of(), Set.of()),
        /** A person's own things: their account, password, notifications. */
        OWN(AccountRole.ALL, AccountRole.ALL),
        /** Read for everyone, never changes data (reports, statistics, checks). */
        READ(AccountRole.ALL, AccountRole.ALL),
        SETTINGS(AccountRole.ALL, EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT)),
        SYSTEM(EnumSet.of(AccountRole.ADMIN), EnumSet.of(AccountRole.ADMIN)),
        ACCOUNTS(EnumSet.of(AccountRole.ADMIN), EnumSet.of(AccountRole.ADMIN)),
        AUDIT(EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.AUDITOR), Set.of()),
        MEMBERS(AccountRole.ALL, EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY)),
        MEDICAL(EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY),
                EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY)),
        PRIVACY(EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY, AccountRole.AUDITOR),
                EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY)),
        RETENTION(EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY, AccountRole.AUDITOR),
                EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT)),
        ACTIVITIES(AccountRole.ALL, EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY,
                AccountRole.OPERATOR)),
        GOVERNANCE(AccountRole.ALL, EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.SECRETARY)),
        FINANCE(AccountRole.ALL, EnumSet.of(AccountRole.ADMIN, AccountRole.PRESIDENT, AccountRole.TREASURER));

        private final Set<AccountRole> readers;
        private final Set<AccountRole> writers;

        Area(Set<AccountRole> readers, Set<AccountRole> writers) {
            this.readers = readers;
            this.writers = writers;
        }

        /** AUDITOR and READ_ONLY never write, whatever an area lists; own things and checks are open to all. */
        public boolean allows(AccountRole role, boolean write) {
            if (role == null) {
                return false;
            }
            if (this == OWN || this == READ) {
                return true;
            }
            return write ? writers.contains(role) && !role.readOnly() : readers.contains(role);
        }
    }

    private record Rule(Pattern path, String method, Area area) {
    }

    private static final List<Rule> RULES = List.of(
            rule("/auth/(login|setup-account|resume|associations|recovery/.*)", null, Area.PUBLIC),
            rule("/auth/.*", null, Area.OWN),
            rule("/associations/setup", "POST", Area.PUBLIC),
            rule("/app/info", "GET", Area.PUBLIC),
            rule("/system/shutdown", null, Area.MAIN_PROCESS),
            rule("/accounts(/.*)?", null, Area.ACCOUNTS),
            rule("/suite/v1/.*", null, Area.PEER),
            rule("/suite(/.*)?", null, Area.SYSTEM),
            rule("/local/v1/.*", null, Area.ASSISTANT),
            rule("/assistants/settings", null, Area.SYSTEM),
            rule("/assistants(/.*)?", null, Area.OWN),
            rule("/notifications(/.*)?", null, Area.OWN),
            // Association profile: its deadlines, documents and places follow their own areas.
            rule("/associations/\\d+/deadlines(/.*)?", null, Area.GOVERNANCE),
            rule("/associations/\\d+/documents(/.*)?", null, Area.GOVERNANCE),
            rule("/associations/\\d+/locations(/.*)?", null, Area.ACTIVITIES),
            rule("/associations/\\d+/(restore)", null, Area.SYSTEM),
            rule("/associations/\\d+", "DELETE", Area.SYSTEM),
            rule("/associations", "POST", Area.SYSTEM),
            rule("/associations(/.*)?", null, Area.SETTINGS),
            rule("/federation(/.*)?", null, Area.SETTINGS),
            rule("/payment-methods(/.*)?", null, Area.FINANCE),
            rule("/backup(/.*)?", null, Area.SYSTEM),
            rule("/database(/.*)?", null, Area.SYSTEM),
            rule("/storage(/.*)?", null, Area.SYSTEM),
            rule("/audit(/.*)?", null, Area.AUDIT),
            rule("/privacy/requests/(erasable-people|\\d+/anonymize)", null, Area.RETENTION),
            rule("/privacy/retention(/.*)?", null, Area.RETENTION),
            rule("/privacy(/.*)?", null, Area.PRIVACY),
            rule("/medical-certificates(/.*)?", null, Area.MEDICAL),
            rule("/members/import-csv(/.*)?", null, Area.MEMBERS),
            rule("/(members|memberships|users|data|data-review)(/.*)?", null, Area.MEMBERS),
            rule("/imports(/.*)?", null, Area.ACTIVITIES),
            rule("/volunteers/expenses/\\d+/status", null, Area.FINANCE),
            rule("/(activities|events|attendance|inventory|volunteers|resources)(/.*)?", null, Area.ACTIVITIES),
            rule("/(assemblies|signatures|communications|certificates)(/.*)?", null, Area.GOVERNANCE),
            rule("/coupons/validate", null, Area.READ),
            rule("/fiscal/invoice-check", null, Area.READ),
            rule("/(finance|budgets|balances|fiscal|cash-registers|coupons)(/.*)?", null, Area.FINANCE),
            rule("/(dashboard|stats|reports|documents|app)(/.*)?", null, Area.READ)
    );

    private AccessPolicy() {
    }

    private static Rule rule(String path, String method, Area area) {
        return new Rule(Pattern.compile(path), method, area);
    }

    /** The path without {@code /api} or {@code /api/v1}; empty when it is not an API path. */
    public static Optional<String> apiPath(String path) {
        if (path == null) {
            return Optional.empty();
        }
        String rest;
        if (path.startsWith("/api/v1/") || path.equals("/api/v1")) {
            rest = path.substring("/api/v1".length());
        } else if (path.startsWith("/api/") || path.equals("/api")) {
            rest = path.substring("/api".length());
        } else {
            return Optional.empty();
        }
        if (rest.length() > 1 && rest.endsWith("/")) {
            rest = rest.substring(0, rest.length() - 1);
        }
        return Optional.of(rest.isEmpty() ? "/" : rest);
    }

    /** The area of an API path (already without its prefix), or empty when no rule knows it. */
    public static Optional<Area> areaOf(String apiPath, String method) {
        for (Rule rule : RULES) {
            if ((rule.method() == null || rule.method().equalsIgnoreCase(method)) && rule.path().matcher(apiPath).matches()) {
                return Optional.of(rule.area());
            }
        }
        return Optional.empty();
    }

    public static boolean isWrite(String method) {
        return !("GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method)
                || "OPTIONS".equalsIgnoreCase(method));
    }

    /** The association named in the path ({@code /associations/{id}...}), if any. */
    public static Optional<Long> pathAssociation(String apiPath) {
        java.util.regex.Matcher matcher = Pattern.compile("/associations/(\\d+)(/.*)?").matcher(apiPath);
        return matcher.matches() ? Optional.of(Long.valueOf(matcher.group(1))) : Optional.empty();
    }
}
