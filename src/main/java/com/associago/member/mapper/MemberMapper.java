package com.associago.member.mapper;

import com.associago.member.Member;
import com.associago.member.dto.MemberDTO;

public final class MemberMapper {

    private MemberMapper() {}

    public static MemberDTO toDTO(Member member) {
        return new MemberDTO(
                member.getId(),
                member.getFirstName(),
                member.getLastName(),
                member.getEmail(),
                member.getPhone(),
                member.getAddress(),
                member.getFiscalCode(),
                member.getBirthDate(),
                member.getMembershipStatus(),
                member.getMemberType(),
                member.getCompletenessScore(),
                member.getMemberCategory(),
                member.getCreatedAt(),
                member.getUpdatedAt()
        );
    }
}
