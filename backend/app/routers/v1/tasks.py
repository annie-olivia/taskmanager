from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
import uuid

from app.database import get_db
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse
from app.dependencies import get_current_user

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get(
    "",
    summary="List tasks",
    description="Returns paginated tasks for the authenticated user. Filter by status or priority.",
)
def get_tasks(
    status: Optional[str] = Query(None, description="Filter: todo | in-progress | done"),
    priority: Optional[str] = Query(None, description="Filter: low | medium | high"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Task).filter(Task.user_id == current_user.id)
    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)

    total = query.count()
    tasks = query.order_by(Task.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return {
        "success": True,
        "data": [TaskResponse.model_validate(t) for t in tasks],
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": -(-total // limit),
        },
    }


@router.post(
    "",
    status_code=201,
    summary="Create a task",
)
def create_task(
    body: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = Task(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        title=body.title,
        description=body.description,
        status=body.status.value,
        priority=body.priority.value,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return {"success": True, "message": "Task created", "data": TaskResponse.model_validate(task)}


@router.get(
    "/{task_id}",
    summary="Get a task",
)
def get_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"success": True, "data": TaskResponse.model_validate(task)}


@router.put(
    "/{task_id}",
    summary="Update a task",
)
def update_task(
    task_id: str,
    body: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    for field, value in body.model_dump(exclude_none=True).items():
        # Convert enum values to their string representation
        setattr(task, field, value.value if hasattr(value, "value") else value)
    db.commit()
    db.refresh(task)
    return {"success": True, "message": "Task updated", "data": TaskResponse.model_validate(task)}


@router.delete(
    "/{task_id}",
    summary="Delete a task",
)
def delete_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
    return {"success": True, "message": "Task deleted"}
