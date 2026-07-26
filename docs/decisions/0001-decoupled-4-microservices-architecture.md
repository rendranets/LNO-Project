# ADR-0001: Decoupled 4-Microservice Architecture

## Status
Accepted

## Date
2026-07-26

## Context
The Work Handover Management System was initially designed as a single monolithic process combining WhatsApp Web client handling, database management, and static web page serving. As requirements grew, the monolithic architecture caused several challenges:
- Chromium headless browser resource consumption impacted web response times.
- Scaling or restarting the web dashboard interrupted active WhatsApp Web WebSocket sessions.
- Inability to independently scale or containerize frontend, API backend, and WhatsApp bot services.

## Decision
Decouple the application into 4 distinct microservices orchestrated via `docker-compose.yml`:
1. `database` (`mysql:8.0` on port 3306)
2. `dashboard-api` (Express + Prisma REST API backend on port 3000)
3. `dashboard` (Express static server + Alpine.js UI on port 8080)
4. `wa-api` (WhatsApp Web.js Bot on port 3001)

## Alternatives Considered

### Monolithic Single-Container Deployment
- **Pros**: Fewer Dockerfiles to maintain.
- **Cons**: High memory overhead, coupled lifecycle, restarting web UI drops WhatsApp session locks.
- **Rejected**: Container isolation and independent scaling are strict requirements.

## Consequences
- **Pros**: Independent container lifecycle, zero cross-service deployment downtime, clear separation of concerns.
- **Cons**: Requires orchestrating multi-container Docker Compose networks (`mysql_data`, `wa_auth_data` volumes).
