from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager

from app.config import settings
from app.database import engine, Base
import app.models.user  # noqa: F401 – register models before create_all
import app.models.task  # noqa: F401
from app.routers.v1 import auth, tasks, admin


@asynccontextmanager
async def lifespan(application: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    redirect_slashes=False,
    title="Backend System API",
    description=(
        "## REST API with JWT Authentication & Role-Based Access Control\n\n"
        "### Roles\n"
        "- **user** – can manage their own tasks\n"
        "- **admin** – can view all users and tasks\n\n"
        "### Auth\n"
        "Call `/api/v1/auth/login` to get a JWT, then click **Authorize** and paste: `Bearer <token>`"
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api-docs",
    redoc_url="/api-redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "Internal server error"},
    )


app.include_router(auth.router, prefix="/api/v1")
app.include_router(tasks.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")


@app.get("/health", tags=["Health"], summary="Health check")
def health():
    return {"status": "OK"}
