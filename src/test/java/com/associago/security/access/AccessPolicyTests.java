package com.associago.security.access;

import com.associago.security.access.AccessPolicy.Area;
import com.associago.security.account.AccountRole;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import static org.assertj.core.api.Assertions.assertThat;

/** B-15: every API endpoint belongs to an area, and the roles read and write what the owner's model says. */
@SpringBootTest
class AccessPolicyTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    @Test
    void everyApiEndpointHasAnArea() {
        List<String> unknown = new ArrayList<>();
        int checked = 0;
        for (RequestMappingInfo info : mappings.getHandlerMethods().keySet()) {
            Set<String> patterns = info.getPathPatternsCondition() != null
                    ? info.getPathPatternsCondition().getPatternValues() : info.getPatternValues();
            Set<RequestMethod> methods = info.getMethodsCondition().getMethods();
            for (String pattern : patterns) {
                String concrete = pattern.replaceAll("\\{[^}]+}", "7");
                if (AccessPolicy.apiPath(concrete).isEmpty()) {
                    continue;
                }
                for (RequestMethod method : methods.isEmpty() ? Set.of(RequestMethod.GET) : methods) {
                    checked++;
                    if (AccessPolicy.areaOf(AccessPolicy.apiPath(concrete).get(), method.name()).isEmpty()) {
                        unknown.add(method + " " + pattern);
                    }
                }
            }
        }
        assertThat(checked).isGreaterThan(250);
        assertThat(unknown).as("endpoints without an area").isEmpty();
    }

    @Test
    void readOnlyRolesNeverWrite() {
        for (Area area : Area.values()) {
            if (area == Area.OWN || area == Area.READ || area == Area.PUBLIC) {
                continue;
            }
            assertThat(area.allows(AccountRole.AUDITOR, true)).as(area + " AUDITOR").isFalse();
            assertThat(area.allows(AccountRole.READ_ONLY, true)).as(area + " READ_ONLY").isFalse();
        }
    }

    @Test
    void eachRoleWritesItsOwnAreas() {
        assertThat(allows(AccountRole.TREASURER, "POST", "/api/v1/finance/transactions")).isTrue();
        assertThat(allows(AccountRole.TREASURER, "POST", "/api/v1/members/7/consents")).isFalse();
        assertThat(allows(AccountRole.SECRETARY, "POST", "/api/v1/memberships")).isTrue();
        assertThat(allows(AccountRole.SECRETARY, "POST", "/api/v1/budgets")).isFalse();
        assertThat(allows(AccountRole.OPERATOR, "POST", "/api/attendance/record")).isTrue();
        assertThat(allows(AccountRole.OPERATOR, "PUT", "/api/v1/volunteers/expenses/7/status")).isFalse();
        assertThat(allows(AccountRole.OPERATOR, "GET", "/api/v1/medical-certificates")).isFalse();
        assertThat(allows(AccountRole.PRESIDENT, "PUT", "/api/associations/7")).isTrue();
        assertThat(allows(AccountRole.PRESIDENT, "GET", "/api/v1/backup/export")).isFalse();
        assertThat(allows(AccountRole.PRESIDENT, "GET", "/api/v1/accounts")).isFalse();
        assertThat(allows(AccountRole.ADMIN, "POST", "/api/v1/accounts")).isTrue();
        assertThat(allows(AccountRole.AUDITOR, "GET", "/api/v1/audit")).isTrue();
        assertThat(allows(AccountRole.READ_ONLY, "GET", "/api/v1/audit")).isFalse();
        assertThat(allows(AccountRole.READ_ONLY, "GET", "/api/v1/members")).isTrue();
        assertThat(allows(AccountRole.READ_ONLY, "POST", "/api/v1/auth/change-password")).isTrue();
        assertThat(allows(AccountRole.SECRETARY, "POST", "/api/v1/privacy/retention/anonymize")).isFalse();
    }

    @Test
    void signInAndRecoveryAreOpen() {
        assertThat(area("POST", "/api/auth/login")).isEqualTo(Area.PUBLIC);
        assertThat(area("POST", "/api/v1/auth/setup-account")).isEqualTo(Area.PUBLIC);
        assertThat(area("POST", "/api/auth/recovery/reset-password")).isEqualTo(Area.PUBLIC);
        assertThat(area("POST", "/api/associations/setup")).isEqualTo(Area.PUBLIC);
        assertThat(area("GET", "/api/v1/auth/me")).isEqualTo(Area.OWN);
        assertThat(area("POST", "/api/v1/system/shutdown")).isEqualTo(Area.MAIN_PROCESS);
        assertThat(AccessPolicy.pathAssociation("/associations/12/locations")).contains(12L);
    }

    private static Area area(String method, String path) {
        return AccessPolicy.areaOf(AccessPolicy.apiPath(path).orElseThrow(), method).orElseThrow();
    }

    private static boolean allows(AccountRole role, String method, String path) {
        return area(method, path).allows(role, AccessPolicy.isWrite(method));
    }
}
