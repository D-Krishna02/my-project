package com.example.accessportal.dto.user;

import com.example.accessportal.model.enums.Role;
import java.time.Instant;

/** Safe view of a user: no password hash. */
public record UserResponseDto(
        String id,
        String name,
        String email,
        Role role,
        Instant createdAt) {
}
