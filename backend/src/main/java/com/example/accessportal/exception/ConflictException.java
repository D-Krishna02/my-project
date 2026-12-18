package com.example.accessportal.exception;

/** 409: the request breaks a business rule given the current database state (e.g. a pending request already exists). */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
