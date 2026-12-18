package com.example.accessportal.model;

import com.example.accessportal.model.enums.AccessLevel;
import com.example.accessportal.model.enums.RequestStatus;
import java.time.Instant;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * Maps to the "access_requests" collection.
 *
 * BUSINESS RULE: a user can have only ONE pending request at a time.
 * It is enforced twice:
 *  1. AccessRequestService checks the database before inserting (gives a clear 409 message).
 *  2. The partial unique index "one_pending_request_per_user" below makes MongoDB itself refuse a
 *     second PENDING document for the same requesterId, even if two submits arrive at the same moment.
 *     The index only covers documents whose status is PENDING, so APPROVED/REJECTED history is unlimited.
 */
@Data
@NoArgsConstructor
@Document(collection = "access_requests")
@CompoundIndexes({
        @CompoundIndex(
                name = "one_pending_request_per_user",
                def = "{ 'requesterId': 1 }",
                unique = true,
                partialFilter = "{ 'status': 'PENDING' }"),
        @CompoundIndex(name = "requester_created", def = "{ 'requesterId': 1, 'createdAt': -1 }"),
        @CompoundIndex(name = "status_created", def = "{ 'status': 1, 'createdAt': -1 }")
})
public class AccessRequest {

    @Id
    private String id;

    /** Human-friendly number, e.g. AR-2026-1A2B3C4D. */
    @Indexed(unique = true)
    private String requestNo;

    // Who asked (copied from the user at submit time so the list needs no join)
    private String requesterId;
    private String requesterName;
    private String requesterEmail;

    // What was asked for
    private String resourceName;
    private AccessLevel accessLevel;
    private String justification;

    private RequestStatus status;

    // Decision (filled only when an APPROVER approves or rejects)
    private String decidedById;
    private String decidedByName;
    private String decisionComment;
    private Instant decidedAt;

    private Instant createdAt;
    private Instant updatedAt;

    /** Optimistic locking: a stale save fails instead of silently overwriting a decision. */
    @Version
    private Long version;
}
