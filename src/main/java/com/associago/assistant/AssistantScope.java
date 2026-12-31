package com.associago.assistant;

import com.associago.security.access.AccessPolicy.Area;
import com.associago.security.account.AccountRole;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import java.util.Arrays;
import java.util.Collection;
import java.util.EnumSet;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * What a personal token may do (ADR-020 §3). A scope never gives more than the role of the account: each one
 * belongs to an area of {@link com.associago.security.access.AccessPolicy}, checked again at every request.
 */
public enum AssistantScope {
    ASSOCIATION_READ("association:read", Area.READ, false),
    ACTIVITIES_READ("activities:read", Area.ACTIVITIES, false),
    GOVERNANCE_READ("governance:read", Area.GOVERNANCE, false),
    FINANCE_READ("finance:read", Area.FINANCE, false),
    MEMBERS_READ("members:read", Area.MEMBERS, false),
    /** Names, contacts and free texts: also needs the administrator's consent for the association. */
    PEOPLE_READ("people:read", Area.MEMBERS, false),
    ACTIVITIES_WRITE("activities:write", Area.ACTIVITIES, true),
    GOVERNANCE_WRITE("governance:write", Area.GOVERNANCE, true);

    private final String value;
    private final Area area;
    private final boolean write;

    AssistantScope(String value, Area area, boolean write) {
        this.value = value;
        this.area = area;
        this.write = write;
    }

    @JsonValue
    public String value() {
        return value;
    }

    public boolean write() {
        return write;
    }

    @JsonCreator
    public static AssistantScope of(String value) {
        return find(value).orElseThrow(() -> new IllegalArgumentException("Unknown scope"));
    }

    private static Optional<AssistantScope> find(String value) {
        return Arrays.stream(values()).filter(scope -> scope.value.equals(value)).findFirst();
    }

    /** The scopes an account of this role can use in an association that allows (or not) data about people. */
    public static Set<AssistantScope> allowed(AccountRole role, boolean peopleAllowed) {
        return Arrays.stream(values())
                .filter(scope -> scope.area.allows(role, scope.write))
                .filter(scope -> scope != PEOPLE_READ || peopleAllowed)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(AssistantScope.class)));
    }

    static String join(Collection<AssistantScope> scopes) {
        return EnumSet.copyOf(scopes).stream().map(AssistantScope::value).collect(Collectors.joining(","));
    }

    /** Scopes of a stored token; one a later version removed is ignored. */
    static Set<AssistantScope> split(String stored) {
        return Arrays.stream(stored.split(",")).map(AssistantScope::find).flatMap(Optional::stream)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(AssistantScope.class)));
    }
}
