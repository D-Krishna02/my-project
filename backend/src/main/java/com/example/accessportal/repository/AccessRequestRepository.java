package com.example.accessportal.repository;

import com.example.accessportal.model.AccessRequest;
import com.example.accessportal.model.enums.RequestStatus;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface AccessRequestRepository extends MongoRepository<AccessRequest, String> {

    /** Used by the business rule: does this user already have a PENDING request? */
    boolean existsByRequesterIdAndStatus(String requesterId, RequestStatus status);

    /** REQUESTER: own requests, newest first. */
    List<AccessRequest> findByRequesterIdOrderByCreatedAtDesc(String requesterId);

    /** APPROVER: all requests, newest first. */
    List<AccessRequest> findAllByOrderByCreatedAtDesc();

    /** APPROVER: requests filtered by status, newest first. */
    List<AccessRequest> findByStatusOrderByCreatedAtDesc(RequestStatus status);

    long countByStatus(RequestStatus status);
}
