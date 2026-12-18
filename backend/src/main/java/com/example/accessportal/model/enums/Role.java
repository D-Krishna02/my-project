package com.example.accessportal.model.enums;

/** REQUESTER submits access requests; APPROVER reviews them. Spring Security sees them as ROLE_REQUESTER / ROLE_APPROVER. */
public enum Role {
    REQUESTER,
    APPROVER
}
