# decisions.md — Distributed Job Queue

> Every significant technical or product decision goes here.
> Format: Decision → Why → What was rejected → Date
> This file becomes interview prep gold.

---

## Decision: Use Node.js + TypeScript + Express + `pg`
**Chose:** Node.js with TypeScript, Express for the HTTP API, and the native `pg` driver for PostgreSQL.
**Why:** It is a familiar stack, keeps dependencies minimal, and the project goal is to demonstrate queue mechanics, not framework wizardry.
**Rejected:** Fastify (faster but less familiar to many), NestJS (too much boilerplate for a 7-day project), Prisma/TypeORM (ORM magic hides the SQL that matters here).
**Trade-off accepted:** Express is less performant than Fastify; manual SQL requires more care with migrations.
**Date:** 2026-06-24
**Interview angle:** "I chose Express and raw SQL because the hardest part of this project is the queue mechanics, not the framework. Keeping the stack boring let me focus on row locks, retries, and durability."

---

## Decision: PostgreSQL as both persistence and queue transport
**Chose:** Store jobs in PostgreSQL and have workers poll that table for new work.
**Why:** It satisfies the explicit PostgreSQL requirement and eliminates the need for Redis/RabbitMQ, reducing operational surface area.
**Rejected:** Redis-backed BullMQ, RabbitMQ, SQS.
**Trade-off accepted:** Higher base latency and polling load versus a purpose-built message broker.
**Date:** 2026-06-24
**Interview angle:** "I wanted to prove a queue can be built on a single durable store. PostgreSQL `FOR UPDATE SKIP LOCKED` gives safe work-stealing without adding another service."

---

## Decision: Polling worker with `FOR UPDATE SKIP LOCKED`
**Chose:** Workers repeatedly query for the oldest available job, lock it with `FOR UPDATE SKIP LOCKED`, then update status to `active`.
**Why:** It is the standard concurrency-safe pattern for Postgres queues and is simple to implement and reason about.
**Rejected:** `LISTEN/NOTIFY` push, PL/pgSQL dequeue function, third-party job libraries.
**Trade-off accepted:** Workers poll rather than reacting instantly; adds slight latency and CPU/database load.
**Date:** 2026-06-24
**Interview angle:** "Row locks guarantee only one worker gets a job. SKIP LOCKED prevents workers from blocking each other. It's the minimal primitive that solves the concurrency problem."

---

## Decision: Job statuses are `pending`, `active`, `completed`, `failed`, `delayed`
**Chose:** A small enum of statuses and a single `jobs` table for tracking.
**Why:** Keeps the data model small and gives users enough visibility without building an event log.
**Rejected:** Separate `job_events` table, fine-grained states like `retrying`/`scheduled`.
**Trade-off accepted:** Less observability into every transition; retry state is implicit from `attempts`, `max_attempts`, and `run_at`.
**Date:** 2026-06-24
**Interview angle:** "I started with five statuses because they cover the lifecycle. If I needed an audit trail later, I'd add an events table without changing the core schema."

---

## Decision: Fixed retry delay, no dead-letter queue
**Chose:** Retries use a configurable fixed backoff. After exhausting attempts the job is marked `failed`.
**Why:** Meets the requirement in the simplest way possible within 7 days.
**Rejected:** Exponential backoff with jitter, dead-letter queue, failure alert hooks.
**Trade-off accepted:** Less graceful for repeated transient failures; failed jobs stay in the main table.
**Date:** 2026-06-24
**Interview angle:** "I shipped fixed backoff to prove retries work. The next iteration would add exponential backoff and a dead-letter queue for manual review."

---
