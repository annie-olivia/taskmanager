# TaskManager – Scalable REST API with Auth & RBAC

Full-stack task management system built with **FastAPI** (Python), **PostgreSQL**, and **React**.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, SQLAlchemy, Pydantic v2 |
| Database | PostgreSQL (cloud – Supabase / Neon / Railway) |
| Auth | JWT (python-jose) + bcrypt (passlib) |
| API Docs | Swagger UI (built-in with FastAPI) |
| Frontend | React 18, Vite, React Router v6, Axios |

---

## Project Structure

```
backend-system/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, lifespan
│   │   ├── config.py          # Environment settings (pydantic-settings)
│   │   ├── database.py        # SQLAlchemy engine + session
│   │   ├── dependencies.py    # JWT guard, role guard
│   │   ├── models/            # SQLAlchemy ORM models
│   │   │   ├── user.py
│   │   │   └── task.py
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   │   ├── auth.py
│   │   │   ├── user.py
│   │   │   └── task.py
│   │   └── routers/v1/        # Versioned API routes
│   │       ├── auth.py
│   │       ├── tasks.py
│   │       └── admin.py
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── context/AuthContext.jsx
    │   ├── services/api.js
    │   ├── components/        # Navbar, ProtectedRoute
    │   └── pages/             # Login, Register, Dashboard, Tasks
    ├── vite.config.js
    └── package.json
```

---

## Quick Start

### 1. Set up the database

Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and copy the connection string.

### 2. Backend

```bash
cd backend

# (Recommended) create a virtual environment
python -m venv venv
venv\Scripts\activate      # Windows
# source venv/bin/activate  # macOS/Linux

pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env and set DATABASE_URL and JWT_SECRET

uvicorn app.main:app --reload --port 8000
```

Tables are created automatically on first start via SQLAlchemy `create_all`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. Access

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000/api/v1 |
| Swagger UI | http://localhost:8000/api-docs |
| ReDoc | http://localhost:8000/api-redoc |

---

## API Reference

### Auth (`/api/v1/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | No | Register a new user |
| POST | `/login` | No | Login, returns JWT |
| GET | `/me` | JWT | Current user profile |

### Tasks (`/api/v1/tasks`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | JWT | List tasks (filter + paginate) |
| POST | `/` | JWT | Create task |
| GET | `/{id}` | JWT | Get single task |
| PUT | `/{id}` | JWT | Update task |
| DELETE | `/{id}` | JWT | Delete task |

**Query params for GET /tasks:** `status`, `priority`, `page`, `limit`

### Admin (`/api/v1/admin`) – role: `admin` only

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/users` | Admin | All users |
| GET | `/tasks` | Admin | All tasks (all users) |
| DELETE | `/users/{id}` | Admin | Delete user + their tasks |

---

## Making Yourself Admin

After registering, run this SQL in your PostgreSQL console:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | – | PostgreSQL connection string |
| `JWT_SECRET` | – | Long random secret key |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm |
| `JWT_EXPIRE_MINUTES` | `10080` | Token lifetime (7 days) |
| `FRONTEND_URL` | `http://localhost:5173` | CORS allowed origin |

---

## Database Schema

### users
| Column | Type | Notes |
|--------|------|-------|
| id | VARCHAR (UUID) | PK |
| name | VARCHAR(50) | |
| email | VARCHAR | Unique |
| hashed_password | VARCHAR | bcrypt |
| role | VARCHAR | `user` \| `admin` |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### tasks
| Column | Type | Notes |
|--------|------|-------|
| id | VARCHAR (UUID) | PK |
| title | VARCHAR(100) | |
| description | VARCHAR(500) | nullable |
| status | VARCHAR | `todo` \| `in-progress` \| `done` |
| priority | VARCHAR | `low` \| `medium` \| `high` |
| user_id | VARCHAR | FK → users.id |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

---

## Scalability Notes

See [SCALABILITY.md](./SCALABILITY.md).
