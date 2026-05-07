from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app import storage
from app.worker import process_judgment_async
import os
import shutil

router = APIRouter()

@router.get("/")
def get_judgments():
    judgments = storage.get_all_judgments()
    return [
        {
            "id": j["id"],
            "case_number": j["case_number"],
            "case_title": j["case_title"],
            "court": j["court"],
            "bench": j["bench"],
            "status": j["status"],
            "created_at": j["created_at"],
        } for j in judgments
    ]

@router.post("/")
async def upload_judgment(
    case_number: str = Form(...),
    case_title: str = Form(...),
    court: str = Form(...),
    bench: str = Form(...),
    file: UploadFile = File(...),
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    # Save PDF to data/pdfs/
    storage._ensure_dirs()
    file_path = os.path.join(storage.PDFS_DIR, f"{case_number}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Create judgment record in JSON
    judgment = storage.create_judgment(
        case_number=case_number,
        case_title=case_title,
        court=court,
        bench=bench,
        pdf_path=file_path,
    )

    # Process in background thread (no Celery needed)
    process_judgment_async(judgment["id"], file_path)

    return {
        "status": "processing",
        "judgment_id": judgment["id"],
        "case_id": case_number,
        "message": "AI is processing the judgment.",
    }
