package com.associago.membership.register;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MembershipRegisterRepository extends JpaRepository<MembershipRegisterEntry, Long> {
    List<MembershipRegisterEntry> findByAssociationIdOrderByIdAsc(Long associationId);
}
