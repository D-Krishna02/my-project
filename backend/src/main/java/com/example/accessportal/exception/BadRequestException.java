package com.example.accessportal.exception;

/** 400: the input is not acceptable. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
