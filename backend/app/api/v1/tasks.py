from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from app.db import get_db
from app.models.judgment import Task, TaskStatus
from pydantic import BaseModel

router = APIRouter()

class TaskUpdateStatus(BaseModel):
    status: TaskStatus

@router.get("/")
def get_tasks(department: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Task)
    if department:
        query = query.filter(Task.department == department)
    
    tasks = query.all()
    # We can't return SQLAlchemy objects directly if we want a clean JSON without Pydantic models in this simple setup
    # So we'll map them to dicts
    return [
        {
            "id": t.id,
            "judgment_id": t.judgment_id,
            "case_id": t.case_id,
            "department": t.department,
            "description": t.description,
            "deadline": t.deadline,
            "status": t.status,
            "created_at": t.created_at
        } for t in tasks
    ]

@router.patch("/{task_id}/status")
def update_task_status(task_id: int, payload: TaskUpdateStatus, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task.status = payload.status
    db.commit()
    db.refresh(task)
    return {"status": "success", "new_status": task.status}
