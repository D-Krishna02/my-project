package com.example.accessportal.dto.request;

import jakarta.validation.constraints.Size;

/** Optional body of the approve / reject endpoints. A comment is required for reject (checked in the service). */
public record DecisionRequestDto(
        @Size(max = 500, message = "Comment must be at most 500 characters") String comment) {
}
