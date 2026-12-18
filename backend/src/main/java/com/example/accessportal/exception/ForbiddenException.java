package com.example.accessportal.exception;

/** 403: logged in, but not allowed to touch this document. */
public class ForbiddenException extends RuntimeException {

    public ForbiddenException(String message) {
        super(message);
    }
}
