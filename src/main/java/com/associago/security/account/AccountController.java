package com.associago.security.account;

import com.associago.security.account.dto.AccountCreateDTO;
import com.associago.security.account.dto.AccountDTO;
import com.associago.security.account.dto.AccountUpdateDTO;
import com.associago.security.account.dto.PasswordResetDTO;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.tenant.AssociationScope;
import com.associago.security.CurrentAccount;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Settings › Users (B-15): the accounts of the active association, for its administrators. */
@RestController
@RequestMapping("/api/v1/accounts")
public class AccountController {

    private final AccountService accounts;
    private final RememberTokens rememberTokens;
    private final AssociationScope scope;

    public AccountController(AccountService accounts, RememberTokens rememberTokens, AssociationScope scope) {
        this.accounts = accounts;
        this.rememberTokens = rememberTokens;
        this.scope = scope;
    }

    @GetMapping
    public List<AccountDTO> list() {
        return accounts.list(scope.required()).stream().map(AccountDTO::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AccountDTO create(@RequestBody AccountCreateDTO dto) {
        return AccountDTO.of(accounts.create(scope.required(), dto));
    }

    @PutMapping("/{id}")
    public AccountDTO update(@PathVariable Long id, @RequestBody AccountUpdateDTO dto) {
        // An administrator cannot lock themselves out by mistake: their own role and access stay.
        boolean self = CurrentAccount.get().map(principal -> id.equals(principal.accountId())).orElse(false);
        if (self && (dto.role() != null || dto.active() != null)) {
            throw new LocalizedException("account.notOnYourself");
        }
        AppAccount account = accounts.update(scope.required(), id, dto);
        if (!account.isActive()) {
            rememberTokens.revokeAll(account.getId());
        }
        return AccountDTO.of(account);
    }

    @PostMapping("/{id}/password")
    public AccountDTO resetPassword(@PathVariable Long id, @RequestBody PasswordResetDTO dto) {
        AppAccount account = accounts.resetPassword(scope.required(), id, dto.password());
        rememberTokens.revokeAll(account.getId());
        return AccountDTO.of(account);
    }
}
