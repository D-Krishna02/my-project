package com.example.accessportal.mapper;

import com.example.accessportal.dto.request.AccessRequestResponseDto;
import com.example.accessportal.dto.user.UserResponseDto;
import com.example.accessportal.model.AccessRequest;
import com.example.accessportal.model.User;

/** Converts MongoDB documents (model) into safe API responses (dto). */
public final class DtoMapper {

    private DtoMapper() {
    }

    public static UserResponseDto user(User u) {
        return new UserResponseDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.getCreatedAt());
    }

    public static AccessRequestResponseDto request(AccessRequest r) {
        return new AccessRequestResponseDto(
                r.getId(),
                r.getRequestNo(),
                r.getRequesterId(),
                r.getRequesterName(),
                r.getRequesterEmail(),
                r.getResourceName(),
                r.getAccessLevel(),
                r.getJustification(),
                r.getStatus(),
                r.getDecidedById(),
                r.getDecidedByName(),
                r.getDecisionComment(),
                r.getDecidedAt(),
                r.getCreatedAt(),
                r.getUpdatedAt());
    }
}
