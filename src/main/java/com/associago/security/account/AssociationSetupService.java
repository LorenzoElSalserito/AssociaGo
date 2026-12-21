package com.associago.security.account;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.association.dto.AssociationCreateDTO;
import com.associago.association.mapper.AssociationMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A new association together with its first administrator (B-15): both are created, or neither. */
@Service
public class AssociationSetupService {

    private final AssociationService associations;
    private final AccountService accounts;

    public AssociationSetupService(AssociationService associations, AccountService accounts) {
        this.associations = associations;
        this.accounts = accounts;
    }

    @Transactional
    public Association setup(AssociationCreateDTO dto) {
        boolean withAdmin = dto.adminUsername() != null && !dto.adminUsername().isBlank();
        if (withAdmin) {
            AccountService.checkPassword(dto.password());
        }
        Association association = associations.create(AssociationMapper.toEntity(dto));
        if (withAdmin) {
            accounts.createFirstAdmin(association.getId(), dto.adminUsername(), dto.adminName(), dto.password());
        }
        return association;
    }
}
