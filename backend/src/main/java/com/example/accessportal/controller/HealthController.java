package com.example.accessportal.controller;

import java.util.Map;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public health check: shows the backend is up AND connected to MongoDB (used by Render and the README). */
@RestController
public class HealthController {

    private final MongoTemplate mongoTemplate;

    public HealthController(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @GetMapping("/api/health")
    public Map<String, Object> health() {
        String db;
        try {
            mongoTemplate.executeCommand("{ ping: 1 }");
            db = "UP";
        } catch (Exception e) {
            db = "DOWN";
        }
        return Map.of("status", "UP", "database", db, "databaseName", mongoTemplate.getDb().getName());
    }
}
