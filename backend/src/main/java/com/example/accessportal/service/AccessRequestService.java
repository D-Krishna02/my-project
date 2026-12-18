package com.example.accessportal.service;

import com.example.accessportal.dto.request.CreateAccessRequestDto;
import com.example.accessportal.dto.request.DecisionRequestDto;
import com.example.accessportal.exception.BadRequestException;
import com.example.accessportal.exception.ConflictException;
import com.example.accessportal.exception.ForbiddenException;
import com.example.accessportal.exception.ResourceNotFoundException;
import com.example.accessportal.model.AccessRequest;
import com.example.accessportal.model.User;
import com.example.accessportal.model.enums.RequestStatus;
import com.example.accessportal.model.enums.Role;
import com.example.accessportal.repository.AccessRequestRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

/** All access request rules live here. Every read and write goes to MongoDB - nothing is kept in memory. */
@Service
public class AccessRequestService {

    static final String ONE_PENDING_MESSAGE =
            "You already have a pending access request. Wait until it is approved or rejected before submitting a new one.";

    private final AccessRequestRepository requests;
    private final MongoTemplate mongoTemplate;
    private final RequestNumberService requestNumbers;

    public AccessRequestService(AccessRequestRepository requests, MongoTemplate mongoTemplate,
                                RequestNumberService requestNumbers) {
        this.requests = requests;
        this.mongoTemplate = mongoTemplate;
        this.requestNumbers = requestNumbers;
    }

    /**
     * REQUESTER submits a request.
     * BUSINESS RULE: only one PENDING request per user at any time.
     *  - Step 1: look in the database for an existing PENDING request -> 409 Conflict if found.
     *  - Step 2: insert. If two submits race past step 1 together, the partial unique index
     *            "one_pending_request_per_user" rejects the second insert -> also 409 Conflict.
     */
    public AccessRequest create(User requester, CreateAccessRequestDto dto) {
        if (requests.existsByRequesterIdAndStatus(requester.getId(), RequestStatus.PENDING)) {
            throw new ConflictException(ONE_PENDING_MESSAGE);
        }

        Instant now = Instant.now();
        AccessRequest request = new AccessRequest();
        request.setRequestNo(requestNumbers.next());
        request.setRequesterId(requester.getId());
        request.setRequesterName(requester.getName());
        request.setRequesterEmail(requester.getEmail());
        request.setResourceName(dto.resourceName().trim());
        request.setAccessLevel(dto.accessLevel());
        request.setJustification(dto.justification().trim());
        request.setStatus(RequestStatus.PENDING);
        request.setCreatedAt(now);
        request.setUpdatedAt(now);

        try {
            return requests.insert(request);
        } catch (DuplicateKeyException e) {
            throw new ConflictException(ONE_PENDING_MESSAGE);
        }
    }

    /** REQUESTER: own requests only (filtered by the logged-in user's id, never by a client-supplied id). */
    public List<AccessRequest> findMine(User requester) {
        return requests.findByRequesterIdOrderByCreatedAtDesc(requester.getId());
    }

    /** APPROVER: all requests, optionally filtered by status. */
    public List<AccessRequest> findAll(RequestStatus status) {
        return status == null
                ? requests.findAllByOrderByCreatedAtDesc()
                : requests.findByStatusOrderByCreatedAtDesc(status);
    }

    /** One request. A REQUESTER may only open their own; an APPROVER may open any. */
    public AccessRequest findById(String id, User viewer) {
        AccessRequest request = requests.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Access request not found"));
        if (viewer.getRole() == Role.REQUESTER && !request.getRequesterId().equals(viewer.getId())) {
            throw new ForbiddenException("You can only view your own access requests");
        }
        return request;
    }

    /** APPROVER: counts per status, for the dashboard. */
    public Map<String, Long> stats() {
        Map<String, Long> counts = new LinkedHashMap<>();
        long total = 0;
        for (RequestStatus s : RequestStatus.values()) {
            long n = requests.countByStatus(s);
            counts.put(s.name(), n);
            total += n;
        }
        counts.put("TOTAL", total);
        return counts;
    }

    public AccessRequest approve(String id, User approver, DecisionRequestDto dto) {
        return decide(id, approver, RequestStatus.APPROVED, dto == null ? null : dto.comment());
    }

    public AccessRequest reject(String id, User approver, DecisionRequestDto dto) {
        String comment = dto == null ? null : dto.comment();
        if (comment == null || comment.isBlank()) {
            throw new BadRequestException("A comment explaining the rejection is required");
        }
        return decide(id, approver, RequestStatus.REJECTED, comment);
    }

    /**
     * Atomic decision: one MongoDB findAndModify that only matches the document while it is still PENDING.
     * If two approvers click at the same moment, exactly one update matches; the other gets 409.
     * Approving/rejecting also frees the requester to submit a new request (no PENDING left).
     */
    private AccessRequest decide(String id, User approver, RequestStatus newStatus, String comment) {
        Instant now = Instant.now();
        Query pendingOnly = new Query(Criteria.where("_id").is(id).and("status").is(RequestStatus.PENDING));
        Update update = new Update()
                .set("status", newStatus)
                .set("decidedById", approver.getId())
                .set("decidedByName", approver.getName())
                .set("decisionComment", comment == null || comment.isBlank() ? null : comment.trim())
                .set("decidedAt", now)
                .set("updatedAt", now)
                .inc("version", 1);

        AccessRequest updated = mongoTemplate.findAndModify(
                pendingOnly, update, FindAndModifyOptions.options().returnNew(true), AccessRequest.class);

        if (updated == null) {
            AccessRequest existing = requests.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Access request not found"));
            throw new ConflictException("This request is already " + existing.getStatus()
                    + ". Only PENDING requests can be approved or rejected.");
        }
        return updated;
    }
}
