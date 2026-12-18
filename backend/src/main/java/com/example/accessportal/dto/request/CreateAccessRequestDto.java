package com.example.accessportal.dto.request;

import com.example.accessportal.model.enums.AccessLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Body of POST /api/requests. Requester details and status are set by the server, never by the client. */
public record CreateAccessRequestDto(
        @NotBlank(message = "Resource name is required")
        @Size(max = 100, message = "Resource name must be at most 100 characters") String resourceName,
        @NotNull(message = "Access level is required (READ, WRITE or ADMIN)") AccessLevel accessLevel,
        @NotBlank(message = "Justification is required")
        @Size(min = 10, max = 500, message = "Justification must be 10 to 500 characters") String justification) {
}
