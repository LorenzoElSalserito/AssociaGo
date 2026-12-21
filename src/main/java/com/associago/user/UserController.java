package com.associago.user;

import com.associago.membership.UserAssociation;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.tenant.AssociationScope;
import com.associago.shared.tenant.ForeignAssociationException;
import com.associago.volunteer.repository.VolunteerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;
    private final UserAssociationRepository memberships;
    private final AssociationScope scope;
    private final VolunteerRepository volunteers;

    @Autowired
    public UserController(UserService userService, UserAssociationRepository memberships, AssociationScope scope,
                          VolunteerRepository volunteers) {
        this.userService = userService;
        this.memberships = memberships;
        this.scope = scope;
        this.volunteers = volunteers;
    }

    /**
     * B-08: with an active association, a person is visible only if linked to it (membership or
     * volunteer record) or not linked to any association yet (just created, or about to be enrolled
     * after the tax-code lookup). People of other associations answer 404, like any foreign row.
     */
    private void requireVisible(Long id) {
        Long active = scope.current();
        if (active == null) {
            return;
        }
        Set<Long> linked = new HashSet<>();
        linked.addAll(memberships.findAssociationIdsByUserId(id));
        linked.addAll(volunteers.findAssociationIdsByUserId(id));
        linked.remove(null);
        if (!linked.isEmpty() && !linked.contains(active)) {
            throw new ForeignAssociationException();
        }
    }

    /** Persons with a membership in the active association (ADR-015). */
    @GetMapping
    public List<User> getAllUsers() {
        return memberships.findByAssociationId(scope.required()).stream().map(UserAssociation::getUser).distinct().toList();
    }

    /**
     * The person with this tax code, if any: the registry is shared by the
     * associations of the installation, so a new member may already be there.
     */
    // Only what enrolling the same person needs (ADR-015): the rest of the record
    // belongs to the associations the person is already a member of.
    @GetMapping("/lookup")
    public ResponseEntity<java.util.Map<String, Object>> lookup(@RequestParam String taxCode) {
        String code = taxCode.trim().toUpperCase(java.util.Locale.ROOT);
        return userService.findByTaxCode(code)
                .map(user -> {
                    java.util.Map<String, Object> found = new java.util.LinkedHashMap<>();
                    found.put("id", user.getId());
                    found.put("firstName", user.getFirstName());
                    found.put("lastName", user.getLastName());
                    found.put("taxCode", user.getTaxCode());
                    return ResponseEntity.ok(found);
                })
                .orElse(ResponseEntity.noContent().build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable Long id) {
        requireVisible(id);
        return userService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public User createUser(@RequestBody User user) {
        return userService.save(user);
    }

    @PutMapping("/{id}")
    public ResponseEntity<User> updateUser(@PathVariable Long id, @RequestBody User userDetails) {
        requireVisible(id);
        return userService.findById(id)
                .map(existingUser -> {
                    if (existingUser.getAnonymizedAt() != null) {
                        // Anonymized for good (ADR-007): the record keeps only its references.
                        throw new LocalizedException("user.anonymized");
                    }
                    existingUser.setFirstName(userDetails.getFirstName());
                    existingUser.setLastName(userDetails.getLastName());
                    existingUser.setTaxCode(userDetails.getTaxCode());
                    existingUser.setEmail(userDetails.getEmail());
                    existingUser.setPhone(userDetails.getPhone());
                    existingUser.setBirthDate(userDetails.getBirthDate());
                    existingUser.setBirthPlace(userDetails.getBirthPlace());
                    existingUser.setGender(userDetails.getGender());
                    existingUser.setAddress(userDetails.getAddress());
                    existingUser.setCity(userDetails.getCity());
                    existingUser.setZipCode(userDetails.getZipCode());
                    return ResponseEntity.ok(userService.save(existingUser));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        requireVisible(id);
        Long active = scope.current();
        if (active != null && memberships.findAssociationIdsByUserId(id).stream()
                .anyMatch(associationId -> !associationId.equals(active))) {
            // The person belongs to another association too: only this membership may end here.
            throw new LocalizedException("user.memberElsewhere");
        }
        // B-16: a person with assembly votes or attendance stays (minutes); the membership is ceased instead.
        if (memberships.countAssemblyRecordsOfPerson(id) > 0) {
            throw new LocalizedException("membership.hasAssemblyRecords");
        }
        if (userService.findById(id).isPresent()) {
            userService.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }
}
