from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.task import Task
from app.schemas.user import UserResponse, UsersListResponse
from app.schemas.task import TaskResponse
from app.dependencies import require_admin

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get(
    "/users",
    response_model=UsersListResponse,
    summary="List all users (admin only)",
)
def get_all_users(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return UsersListResponse(count=len(users), data=[UserResponse.model_validate(u) for u in users])


@router.get(
    "/tasks",
    summary="List all tasks across all users (admin only)",
)
def get_all_tasks(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    tasks = db.query(Task).order_by(Task.created_at.desc()).all()
    return {"success": True, "count": len(tasks), "data": [TaskResponse.model_validate(t) for t in tasks]}


@router.delete(
    "/users/{user_id}",
    summary="Delete a user and all their tasks (admin only)",
)
def delete_user(user_id: str, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return {"success": True, "message": "User and their tasks deleted"}
