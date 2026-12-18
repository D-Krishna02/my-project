package com.example.accessportal.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.accessportal.dto.request.CreateAccessRequestDto;
import com.example.accessportal.dto.request.DecisionRequestDto;
import com.example.accessportal.exception.BadRequestException;
import com.example.accessportal.exception.ConflictException;
import com.example.accessportal.exception.ForbiddenException;
import com.example.accessportal.exception.ResourceNotFoundException;
import com.example.accessportal.model.AccessRequest;
import com.example.accessportal.model.User;
import com.example.accessportal.model.enums.AccessLevel;
import com.example.accessportal.model.enums.RequestStatus;
import com.example.accessportal.model.enums.Role;
import com.example.accessportal.repository.AccessRequestRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

/** Unit tests for the access request rules. MongoDB is mocked, so no database is needed. */
@ExtendWith(MockitoExtension.class)
class AccessRequestServiceTest {

    @Mock
    private AccessRequestRepository requests;
    @Mock
    private MongoTemplate mongoTemplate;

    private AccessRequestService service;
    private User requester;
    private User approver;
    private final CreateAccessRequestDto dto =
            new CreateAccessRequestDto("  Prod DB ", AccessLevel.READ, " Need to debug the invoice report ");

    @BeforeEach
    void setUp() {
        service = new AccessRequestService(requests, mongoTemplate, new RequestNumberService());
        requester = user("u1", "Asha", Role.REQUESTER);
        approver = user("a1", "Priya", Role.APPROVER);
    }

    @Test
    void create_savesPendingRequestWithRequesterDetails() {
        when(requests.existsByRequesterIdAndStatus("u1", RequestStatus.PENDING)).thenReturn(false);
        when(requests.insert(any(AccessRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        AccessRequest saved = service.create(requester, dto);

        assertThat(saved.getStatus()).isEqualTo(RequestStatus.PENDING);
        assertThat(saved.getRequesterId()).isEqualTo("u1");
        assertThat(saved.getRequesterName()).isEqualTo("Asha");
        assertThat(saved.getResourceName()).isEqualTo("Prod DB");
        assertThat(saved.getJustification()).isEqualTo("Need to debug the invoice report");
        assertThat(saved.getRequestNo()).startsWith("AR-");
    }

    @Test
    void create_rejectedWhenUserAlreadyHasPendingRequest() {
        when(requests.existsByRequesterIdAndStatus("u1", RequestStatus.PENDING)).thenReturn(true);

        assertThatThrownBy(() -> service.create(requester, dto))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("already have a pending");
        verify(requests, never()).insert(any(AccessRequest.class));
    }

    @Test
    void create_raceCaughtByUniqueIndexBecomesConflict() {
        // Both requests passed the check at the same moment; MongoDB's partial unique index refuses the second.
        when(requests.existsByRequesterIdAndStatus("u1", RequestStatus.PENDING)).thenReturn(false);
        when(requests.insert(any(AccessRequest.class))).thenThrow(new DuplicateKeyException("E11000"));

        assertThatThrownBy(() -> service.create(requester, dto)).isInstanceOf(ConflictException.class);
    }

    @Test
    void approve_updatesOnlyPendingRequest() {
        AccessRequest approved = request("r1", "u1", RequestStatus.APPROVED);
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class),
                eq(AccessRequest.class))).thenReturn(approved);

        AccessRequest result = service.approve("r1", approver, new DecisionRequestDto("ok"));

        assertThat(result.getStatus()).isEqualTo(RequestStatus.APPROVED);
    }

    @Test
    void approve_alreadyDecidedRequestIsConflict() {
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class),
                eq(AccessRequest.class))).thenReturn(null);
        when(requests.findById("r1")).thenReturn(Optional.of(request("r1", "u1", RequestStatus.REJECTED)));

        assertThatThrownBy(() -> service.approve("r1", approver, null))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("already REJECTED");
    }

    @Test
    void approve_unknownRequestIsNotFound() {
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class),
                eq(AccessRequest.class))).thenReturn(null);
        when(requests.findById("nope")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.approve("nope", approver, null))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void reject_requiresComment() {
        assertThatThrownBy(() -> service.reject("r1", approver, new DecisionRequestDto("  ")))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void findById_requesterCannotSeeSomeoneElsesRequest() {
        when(requests.findById("r9")).thenReturn(Optional.of(request("r9", "someone-else", RequestStatus.PENDING)));

        assertThatThrownBy(() -> service.findById("r9", requester)).isInstanceOf(ForbiddenException.class);
    }

    @Test
    void findById_approverCanSeeAnyRequest() {
        when(requests.findById("r9")).thenReturn(Optional.of(request("r9", "someone-else", RequestStatus.PENDING)));

        assertThat(service.findById("r9", approver).getId()).isEqualTo("r9");
    }

    private static User user(String id, String name, Role role) {
        User u = new User();
        u.setId(id);
        u.setName(name);
        u.setEmail(name.toLowerCase() + "@test.com");
        u.setRole(role);
        return u;
    }

    private static AccessRequest request(String id, String requesterId, RequestStatus status) {
        AccessRequest r = new AccessRequest();
        r.setId(id);
        r.setRequesterId(requesterId);
        r.setStatus(status);
        return r;
    }
}
