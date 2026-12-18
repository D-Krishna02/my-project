package com.example.accessportal.service;

import java.time.Year;
import java.time.ZoneOffset;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Generates AR-2026-1A2B3C4D style numbers. Uniqueness is backed by the unique index on requestNo. */
@Service
public class RequestNumberService {

    public String next() {
        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return "AR-" + Year.now(ZoneOffset.UTC).getValue() + "-" + suffix;
    }
}
