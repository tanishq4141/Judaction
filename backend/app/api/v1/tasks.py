from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app import storage

router = APIRouter()

class TaskUpdateStatus(BaseModel):
    status: str

class TaskCreateUpdate(BaseModel):
    department: str
    specific_entity: Optional[str] = ""
    description: str
    deadline: datetime

@router.get("/")
def get_tasks(department: Optional[str] = None, role: Optional[str] = "Judge"):
    all_tasks = storage.get_all_tasks()
    all_judgments = storage.get_all_judgments()

    # Build a lookup for judgments by id
    judgment_map = {j["id"]: j for j in all_judgments}

    # Filter
    if department and department != "Judge":
        all_tasks = [t for t in all_tasks if t["department"] == department and t["status"] != "DRAFT"]

    results = []
    for task in all_tasks:
        j = judgment_map.get(task.get("judgment_id"))
        results.append({
            "id": task["id"],
            "judgment_id": task.get("judgment_id"),
            "case_id": task.get("case_id", ""),
            "department": task["department"],
            "specific_entity": task.get("specific_entity", ""),
            "description": task["description"],
            "deadline": task.get("deadline", ""),
            "status": task.get("status", "DRAFT"),
            "action_type": task.get("action_type", "compliance"),
            "confidence": task.get("confidence", 0.5),
            "source_text": task.get("source_text", ""),
            "created_at": task.get("created_at", ""),
            "judgment": {
                "case_title": j["case_title"] if j else "",
                "court": j["court"] if j else "",
                "bench": j["bench"] if j else "",
                "judgment_date": j["created_at"] if j else "",
            } if j else None,
        })
    return results

@router.patch("/{task_id}/status")
def update_task_status(task_id: int, payload: TaskUpdateStatus):
    storage.update_task(task_id, {"status": payload.status})
    return {"status": "success", "new_status": payload.status}

@router.post("/publish/{case_id}")
def publish_drafts(case_id: str):
    all_tasks = storage.get_all_tasks()
    count = 0
    for task in all_tasks:
        if task.get("case_id") == case_id and task.get("status") == "DRAFT":
            storage.update_task(task["id"], {"status": "PENDING"})
            count += 1
    return {"status": "success", "published_count": count}

@router.put("/{task_id}")
def edit_task(task_id: int, payload: TaskCreateUpdate):
    storage.update_task(task_id, {
        "department": payload.department,
        "specific_entity": payload.specific_entity,
        "description": payload.description,
        "deadline": payload.deadline.isoformat(),
    })
    return {"status": "success"}

@router.delete("/{task_id}")
def delete_task_endpoint(task_id: int):
    storage.delete_task(task_id)
    return {"status": "success"}
