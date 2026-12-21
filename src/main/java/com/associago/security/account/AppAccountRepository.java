package com.associago.security.account;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppAccountRepository extends JpaRepository<AppAccount, Long> {

    List<AppAccount> findByAssociationIdOrderByDisplayNameAscIdAsc(Long associationId);

    Optional<AppAccount> findByAssociationIdAndUsername(Long associationId, String username);

    boolean existsByAssociationId(Long associationId);

    long countByAssociationIdAndRoleAndActiveTrue(Long associationId, AccountRole role);
}
