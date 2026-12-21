package com.associago.shared.web;

import com.associago.coupon.Coupon;
import com.associago.event.Event;
import com.associago.event.EventParticipant;
import com.associago.membership.register.MembershipRegisterEntry;
import java.lang.reflect.Method;
import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import static org.assertj.core.api.Assertions.assertThat;

class NewRecordBodyAdviceTests {

    private final NewRecordBodyAdvice advice = new NewRecordBodyAdvice();

    @SuppressWarnings("unused")
    static class Endpoints {
        @PostMapping
        public Coupon create(@RequestBody Coupon coupon) {
            return coupon;
        }

        @PutMapping("/{id}")
        public Coupon update(@RequestBody Coupon coupon) {
            return coupon;
        }

        @PostMapping("/{id}/participants")
        public EventParticipant join(@RequestBody EventParticipant participant) {
            return participant;
        }

        @PostMapping("/register")
        public MembershipRegisterEntry register(@RequestBody MembershipRegisterEntry entry) {
            return entry;
        }

        @PostMapping("/search")
        public String search(@RequestBody String query) {
            return query;
        }
    }

    private static MethodParameter body(String name, Class<?> type) throws NoSuchMethodException {
        Method method = Endpoints.class.getMethod(name, type);
        return new MethodParameter(method, 0);
    }

    private Object read(MethodParameter parameter, Object body) {
        if (!advice.supports(parameter, parameter.getParameterType(), MappingJackson2HttpMessageConverter.class)) {
            return body;
        }
        return advice.afterBodyRead(body, null, parameter, parameter.getParameterType(),
                MappingJackson2HttpMessageConverter.class);
    }

    @Test
    void aCreateNeverTakesTheRecordIdFromTheBody() throws Exception {
        Coupon sent = new Coupon();
        sent.setId(42L);
        Coupon created = (Coupon) read(body("create", Coupon.class), sent);
        assertThat(created.getId()).isNull();
    }

    @Test
    void anUpdateKeepsItsBodyAsSent() throws Exception {
        Coupon sent = new Coupon();
        sent.setId(42L);
        assertThat(((Coupon) read(body("update", Coupon.class), sent)).getId()).isEqualTo(42L);
    }

    @Test
    void idsOfReferencedRecordsStayBecauseTheyAreLinks() throws Exception {
        Event event = new Event();
        event.setId(7L);
        EventParticipant sent = new EventParticipant();
        sent.setId(99L);
        sent.setEvent(event);
        EventParticipant created = (EventParticipant) read(body("join", EventParticipant.class), sent);
        assertThat(created.getId()).isNull();
        assertThat(created.getEvent().getId()).isEqualTo(7L);
    }

    @Test
    void idsTheApplicationAssignsAndNonEntityBodiesAreLeftAlone() throws Exception {
        MethodParameter register = body("register", MembershipRegisterEntry.class);
        MembershipRegisterEntry entry = new MembershipRegisterEntry();
        ReflectionTestUtils.setField(entry, "id", 12L);
        read(register, entry);
        assertThat(ReflectionTestUtils.getField(entry, "id")).isEqualTo(12L);
        assertThat(advice.supports(body("search", String.class), String.class, MappingJackson2HttpMessageConverter.class)).isFalse();
    }
}
