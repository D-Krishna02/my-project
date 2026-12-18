package com.example.accessportal.controller;

import com.example.accessportal.dto.common.ApiResponse;
import com.example.accessportal.dto.request.AccessRequestResponseDto;
import com.example.accessportal.dto.request.CreateAccessRequestDto;
import com.example.accessportal.dto.request.DecisionRequestDto;
import com.example.accessportal.mapper.DtoMapper;
import com.example.accessportal.model.enums.RequestStatus;
import com.example.accessportal.security.UserPrincipal;
import com.example.accessportal.service.AccessRequestService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/requests")
public class AccessRequestController {

    private final AccessRequestService service;

    public AccessRequestController(AccessRequestService service) {
        this.service = service;
    }

    /** REQUESTER submits a new access request. 409 if they already have a PENDING one. */
    @PostMapping
    @PreAuthorize("hasRole('REQUESTER')")
    @SecurityRequirement(name = "csrfToken")
    public ResponseEntity<ApiResponse<AccessRequestResponseDto>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateAccessRequestDto dto) {
        var created = service.create(principal.getUser(), dto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Access request submitted", DtoMapper.request(created)));
    }

    /** REQUESTER: own requests with their current status. */
    @GetMapping("/my")
    @PreAuthorize("hasRole('REQUESTER')")
    public ApiResponse<List<AccessRequestResponseDto>> mine(@AuthenticationPrincipal UserPrincipal principal) {
        var list = service.findMine(principal.getUser()).stream().map(DtoMapper::request).toList();
        return ApiResponse.success("Your access requests", list);
    }

    /** APPROVER: all requests, optional ?status=PENDING|APPROVED|REJECTED. */
    @GetMapping
    @PreAuthorize("hasRole('APPROVER')")
    public ApiResponse<List<AccessRequestResponseDto>> all(
            @RequestParam(required = false) RequestStatus status) {
        var list = service.findAll(status).stream().map(DtoMapper::request).toList();
        return ApiResponse.success("All access requests", list);
    }

    /** APPROVER: number of requests per status. */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('APPROVER')")
    public ApiResponse<Map<String, Long>> stats() {
        return ApiResponse.success("Request counts by status", service.stats());
    }

    /** Any logged-in user; a REQUESTER only gets their own request (403 otherwise). */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<AccessRequestResponseDto> one(@PathVariable String id,
                                                     @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success("Access request", DtoMapper.request(service.findById(id, principal.getUser())));
    }

    /** APPROVER approves a PENDING request. Optional body: { "comment": "..." }. */
    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasRole('APPROVER')")
    @SecurityRequirement(name = "csrfToken")
    public ApiResponse<AccessRequestResponseDto> approve(@PathVariable String id,
                                                         @AuthenticationPrincipal UserPrincipal principal,
                                                         @Valid @RequestBody(required = false) DecisionRequestDto dto) {
        return ApiResponse.success("Access request approved",
                DtoMapper.request(service.approve(id, principal.getUser(), dto)));
    }

    /** APPROVER rejects a PENDING request. Body: { "comment": "reason" } (required). */
    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasRole('APPROVER')")
    @SecurityRequirement(name = "csrfToken")
    public ApiResponse<AccessRequestResponseDto> reject(@PathVariable String id,
                                                        @AuthenticationPrincipal UserPrincipal principal,
                                                        @Valid @RequestBody(required = false) DecisionRequestDto dto) {
        return ApiResponse.success("Access request rejected",
                DtoMapper.request(service.reject(id, principal.getUser(), dto)));
    }
}
