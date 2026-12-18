package com.example.accessportal.config;

import com.example.accessportal.model.User;
import com.example.accessportal.model.enums.Role;
import com.example.accessportal.repository.UserRepository;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Public registration only creates REQUESTERs, so APPROVER accounts are created here at startup
 * from environment variables (APPROVER_EMAIL, APPROVER_PASSWORD, APPROVER_NAME).
 * No credentials are hardcoded. If the variables are not set, nothing is created.
 * If the user already exists it is left unchanged.
 */
@Component
public class ApproverSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ApproverSeeder.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String name;

    public ApproverSeeder(UserRepository users, PasswordEncoder passwordEncoder,
                          @Value("${app.seed.approver.email:}") String email,
                          @Value("${app.seed.approver.password:}") String password,
                          @Value("${app.seed.approver.name:Approver}") String name) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
        this.name = name;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || password.isBlank()) {
            log.warn("APPROVER_EMAIL / APPROVER_PASSWORD not set: no approver account was seeded.");
            return;
        }
        String normalized = email.trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(normalized)) {
            log.info("Approver {} already exists.", normalized);
            return;
        }
        if (password.length() < 8) {
            log.warn("APPROVER_PASSWORD must be at least 8 characters: approver was not seeded.");
            return;
        }
        Instant now = Instant.now();
        User approver = new User();
        approver.setName(name.trim());
        approver.setEmail(normalized);
        approver.setPasswordHash(passwordEncoder.encode(password));
        approver.setRole(Role.APPROVER);
        approver.setCreatedAt(now);
        approver.setUpdatedAt(now);
        users.save(approver);
        log.info("Seeded APPROVER account {}.", normalized);
    }
}
