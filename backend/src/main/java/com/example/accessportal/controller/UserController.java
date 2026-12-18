package com.example.accessportal.controller;

import com.example.accessportal.dto.common.ApiResponse;
import com.example.accessportal.dto.user.UserResponseDto;
import com.example.accessportal.mapper.DtoMapper;
import com.example.accessportal.security.UserPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    /** The logged-in user (read from MongoDB by the JWT filter). The front end calls this on page load. */
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<UserResponseDto> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success("Current user", DtoMapper.user(principal.getUser()));
    }
}
