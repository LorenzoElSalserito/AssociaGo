package com.associago.member;

import com.associago.association.Association;
import com.associago.member.repository.MemberConsentRepository;
import com.associago.membership.UserAssociation;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MemberServiceTests {

    @Mock
    private UserAssociationRepository memberships;

    @Mock
    private UserRepository users;

    @Mock
    private MemberConsentRepository consentRepository;

    private MemberService service() {
        return new MemberService(memberships, users, consentRepository);
    }

    @Test
    void membersAreThePersonsOfTheAssociationSortedByName() {
        when(memberships.findByAssociationId(4L)).thenReturn(List.of(
                membership(person(2L, "Bruno", "Verdi"), "ACTIVE"), membership(completePerson(), "RESIGNED")));

        List<Member> members = service().getMembers(4L);

        assertThat(members).extracting(Member::getLastName).containsExactly("Rossi", "Verdi");
        Member ada = members.get(0);
        assertThat(ada.getId()).isEqualTo(1L);
        assertThat(ada.getFiscalCode()).isEqualTo("RSSMRA80A01H501U");
        assertThat(ada.getMembershipStatus()).isEqualTo("RESIGNED");
        assertThat(ada.getCompletenessScore()).isEqualTo(100);
    }

    @Test
    void duplicateFoundByTaxCodeAndEmailIsReturnedOnce() {
        User ada = completePerson();
        when(users.findByTaxCode("RSSMRA80A01H501U")).thenReturn(Optional.of(ada));
        when(users.findByEmailIgnoreCase("ada@example.org")).thenReturn(Optional.of(ada));

        List<Member> duplicates = service().findDuplicates("ada@example.org", " rssmra80a01h501u ");

        assertThat(duplicates).extracting(Member::getId).containsExactly(1L);
    }

    @Test
    void consentLifecycleRecordsGrantAndRevocationForThePerson() {
        ArgumentCaptor<MemberConsent> captor = ArgumentCaptor.forClass(MemberConsent.class);
        when(users.findById(3L)).thenReturn(Optional.of(person(3L, "Ada", "Rossi")));
        when(consentRepository.save(captor.capture())).thenAnswer(invocation -> invocation.getArgument(0));

        MemberConsent granted = service().grantConsent(3L, 4L, "PRIVACY", "CONSENT");

        assertThat(granted.getUserId()).isEqualTo(3L);
        assertThat(granted.isGranted()).isTrue();
        assertThat(granted.getGrantedAt()).isNotNull();
        when(consentRepository.findById(9L)).thenReturn(Optional.of(granted));

        MemberConsent revoked = service().revokeConsent(9L);

        assertThat(revoked.isGranted()).isFalse();
        assertThat(revoked.getRevokedAt()).isNotNull();
    }

    private static UserAssociation membership(User user, String status) {
        Association association = new Association();
        association.setId(4L);
        UserAssociation membership = new UserAssociation();
        membership.setUser(user);
        membership.setAssociation(association);
        membership.setStatus(status);
        membership.setJoinDate(LocalDate.of(2024, 1, 1));
        return membership;
    }

    private static User person(Long id, String firstName, String lastName) {
        User user = new User();
        user.setId(id);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        return user;
    }

    private static User completePerson() {
        User user = person(1L, "Ada", "Rossi");
        user.setEmail("ada@example.org");
        user.setPhone("123456789");
        user.setAddress("Via Roma 1");
        user.setTaxCode("RSSMRA80A01H501U");
        user.setBirthDate(LocalDate.of(1980, 1, 1));
        return user;
    }
}
