package com.example.accessportal.dto.auth;

import com.example.accessportal.dto.user.UserResponseDto;

/** Returned by POST /api/auth/login. The JWT is NOT in the body: it is sent only in the HttpOnly "accessToken" cookie. */
public record LoginResponseDto(UserResponseDto user) {
}
