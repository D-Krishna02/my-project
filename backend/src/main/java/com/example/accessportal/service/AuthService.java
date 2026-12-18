package com.example.accessportal.service;

import com.example.accessportal.dto.auth.LoginRequestDto;
import com.example.accessportal.dto.auth.RegisterRequestDto;
import com.example.accessportal.exception.ConflictException;
import com.example.accessportal.model.User;
import com.example.accessportal.model.enums.Role;
import com.example.accessportal.repository.UserRepository;
import com.example.accessportal.security.UserPrincipal;
import java.time.Instant;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
    }

    /**
     * Public self-registration always creates a REQUESTER. The client cannot choose the role,
     * so nobody can make themselves an APPROVER. Approvers are created by ApproverSeeder from env variables.
     */
    public User register(RegisterRequestDto dto) {
        String email = dto.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email is already registered");
        }
        Instant now = Instant.now();
        User user = new User();
        user.setName(dto.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(dto.password()));
        user.setRole(Role.REQUESTER);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        try {
            return users.save(user);
        } catch (DuplicateKeyException e) {
            // Two registrations with the same email at the same moment: the unique index rejects the second.
            throw new ConflictException("Email is already registered");
        }
    }

    /**
     * Checks email + password with Spring Security (BCrypt) and records lastLoginAt.
     * A wrong password throws BadCredentialsException, mapped to 401 by GlobalExceptionHandler.
     */
    public UserPrincipal login(LoginRequestDto dto) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(dto.email().trim().toLowerCase(), dto.password()));
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();

        User user = principal.getUser();
        user.setLastLoginAt(Instant.now());
        users.save(user);
        return principal;
    }
}
