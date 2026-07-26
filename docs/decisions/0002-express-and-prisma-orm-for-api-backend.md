# ADR-0002: Express + Prisma ORM for API Backend

## Status
Accepted

## Date
2026-07-26

## Context
The `dashboard-api` microservice handles CRUD operations on handover records (`handovers` table). The initial implementation relied on raw SQL query strings (`INSERT INTO handovers ... VALUES (?, ?, ...)`), which required manual string parameter mapping, verbose error handling, and manual schema migrations.

## Decision
Use **Express.js with Prisma ORM** (`@prisma/client`) for the `dashboard-api` service.

## Alternatives Considered

### Raw MySQL Driver (`mysql2`)
- **Pros**: Zero additional abstractions.
- **Cons**: High risk of syntax errors in complex raw SQL strings, no auto-generated type definitions, manual schema management.
- **Rejected**: High maintenance overhead.

### TypeORM / Sequelize
- **Pros**: Established Node.js ORMs.
- **Cons**: Verbose configuration and migration setups compared to Prisma's single `schema.prisma`.
- **Rejected**: Prisma provides superior developer ergonomics and auto-generated query clients.

## Consequences
- **Pros**: Clean 1-line CRUD handlers (`prisma.handover.findMany()`, `prisma.handover.create()`), automatic database push (`npx prisma db push`), type safety.
- **Cons**: Adds build step (`npx prisma generate`) in `Dockerfile`.
