package com.associago.security.account;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RememberTokenRepository extends JpaRepository<RememberToken, Long> {

    Optional<RememberToken> findByTokenHash(String tokenHash);

    void deleteByAccountId(Long accountId);
}
