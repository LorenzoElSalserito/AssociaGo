package com.associago.document;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DocumentExportRepository extends JpaRepository<DocumentExport, Long> {

    List<DocumentExport> findByAssociationIdOrderByGeneratedAtDescIdDesc(Long associationId, Pageable page);

    List<DocumentExport> findByAssociationIdAndSha256(Long associationId, String sha256);
}
