from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from sqlalchemy.orm import Session
from app.db import get_db
from app.models.judgment import Judgment
import os
import shutil

from app.worker import process_judgment_task

router = APIRouter()

UPLOAD_DIR = "/tmp/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.get("/")
def get_judgments(db: Session = Depends(get_db)):
    judgments = db.query(Judgment).all()
    return [
        {
            "id": j.id,
            "case_number": j.case_number,
            "case_title": j.case_title,
            "court": j.court,
            "bench": j.bench,
            "status": j.status,
            "created_at": j.created_at
        } for j in judgments
    ]

@router.post("/")
async def upload_judgment(
    case_number: str = Form(...),
    case_title: str = Form(...),
    court: str = Form(...),
    bench: str = Form(...),
    file: UploadFile = File(...), 
    db: Session = Depends(get_db)
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    file_path = os.path.join(UPLOAD_DIR, f"{case_number}_{file.filename}")
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    new_judgment = Judgment(
        case_number=case_number,
        case_title=case_title,
        court=court,
        bench=bench,
        pdf_s3_key=file_path, 
        status="processing"
    )
    db.add(new_judgment)
    db.commit()
    db.refresh(new_judgment)

    # Trigger async Celery task
    process_judgment_task.delay(new_judgment.id, file_path)

    return {
        "status": "processing",
        "judgment_id": new_judgment.id,
        "case_id": case_number,
        "message": "AI is processing the judgment."
    }
