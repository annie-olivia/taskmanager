# Scalability Notes

## Current Architecture

Single-process FastAPI server → Cloud PostgreSQL (Supabase / Neon / Railway).

FastAPI uses **async-capable ASGI** (Uvicorn/Gunicorn), so adding concurrency is a configuration change, not a rewrite.

---

## Horizontal Scaling

**Stateless JWT authentication** means any replica can verify any token without shared state. Scale horizontally by running N identical containers behind a load balancer (nginx, AWS ALB, or Cloudflare):

```
Client → Load Balancer → [API pod 1]
                       → [API pod 2]
                       → [API pod 3]  → Cloud PostgreSQL
```

PostgreSQL connection pooling (PgBouncer or Supabase built-in pooler) prevents connection exhaustion as pods multiply.

---

## Caching Layer (Redis)

Add Redis to reduce database load:

- **GET /tasks** – cache per-user task list with a 30 s TTL; invalidate on any write.
- **JWT blocklist** – store revoked tokens in Redis for instant logout without DB round-trips.
- **Rate limiting** – use Redis-backed sliding window counters (e.g., `fastapi-limiter`).

```python
# Example with redis-py + fastapi-cache2
@router.get("/tasks")
@cache(expire=30)
async def get_tasks(...):
    ...
```

---

## Async Database (next step)

Switch to `asyncpg` + `SQLAlchemy async` to get true non-blocking I/O per request:

```
# requirements addition
asyncpg==0.29.0
```

```python
# database.py (async version)
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession

engine = create_async_engine(DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://"))
```

---

## Microservices Path

When the system grows, split along domain boundaries:

| Service | Owns |
|---------|------|
| `auth-service` | Registration, login, token refresh |
| `task-service` | CRUD for tasks |
| `user-service` | Profiles, preferences |
| `admin-service` | Analytics, user management |

Services communicate via REST for synchronous calls and a message broker (RabbitMQ / Kafka) for async events (e.g., "user deleted" → task-service purges their tasks).

An **API Gateway** (Kong, AWS API GW) handles routing, rate limiting, and auth token verification before traffic reaches individual services.

---

## Containerisation & Orchestration

**Local dev:**
```bash
docker-compose up   # spins api + postgres + redis
```

**Production (Kubernetes):**
- Each service → Deployment + HPA (autoscale on CPU/RPS)
- Single Ingress routes `/api/v1/auth` → auth-service, `/api/v1/tasks` → task-service
- Health checks via `/health` endpoint already implemented

---

## CI/CD Pipeline

```
Push → GitHub Actions
  1. Lint (ruff/flake8) + type-check (mypy)
  2. Run tests (pytest)
  3. Build Docker image → push to registry
  4. Rolling deploy to Kubernetes / Render / Railway
```

---

## Summary Checklist

| Concern | Solution |
|---------|---------|
| Stateless auth | JWT (done) |
| Horizontal scale | Multiple Uvicorn workers / containers |
| DB connection pooling | PgBouncer / Supabase pooler |
| Caching | Redis + fastapi-cache2 |
| Async I/O | asyncpg + SQLAlchemy async |
| Service isolation | Microservices + message broker |
| Observability | Structured logging → ELK / Datadog |
| Deployment | Docker + Kubernetes + HPA |
