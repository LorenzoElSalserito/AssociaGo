package com.associago.compliance;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DataSubjectRequestRepository extends JpaRepository<DataSubjectRequest, Long> {

    List<DataSubjectRequest> findByAssociationIdOrderByReceivedOnDescIdDesc(Long associationId);
}
