package com.example.accessportal.dto.request;

import com.example.accessportal.model.enums.AccessLevel;
import com.example.accessportal.model.enums.RequestStatus;
import java.time.Instant;

/** What the API returns for one access request. */
public record AccessRequestResponseDto(
        String id,
        String requestNo,
        String requesterId,
        String requesterName,
        String requesterEmail,
        String resourceName,
        AccessLevel accessLevel,
        String justification,
        RequestStatus status,
        String decidedById,
        String decidedByName,
        String decisionComment,
        Instant decidedAt,
        Instant createdAt,
        Instant updatedAt) {
}
