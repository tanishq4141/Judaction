"""
Simple JSON file-based storage for judgments and tasks.
All data lives in the ./data folder:
  data/
    judgments.json   — list of all judgment metadata
    tasks.json       — list of all tasks
    pdfs/            — uploaded PDF files
"""
import json
import os
import threading
from datetime import datetime
from typing import List, Optional

DATA_DIR = "data"
PDFS_DIR = os.path.join(DATA_DIR, "pdfs")
JUDGMENTS_FILE = os.path.join(DATA_DIR, "judgments.json")
TASKS_FILE = os.path.join(DATA_DIR, "tasks.json")

_lock = threading.Lock()


def _ensure_dirs():
    os.makedirs(PDFS_DIR, exist_ok=True)


def _read_json(path: str) -> list:
    if not os.path.exists(path):
        return []
    with open(path, "r") as f:
        return json.load(f)


def _write_json(path: str, data: list):
    _ensure_dirs()
    with open(path, "w") as f:
        json.dump(data, f, indent=2, default=str)


# ── Judgments ──────────────────────────────────────────────

def get_all_judgments() -> list:
    return _read_json(JUDGMENTS_FILE)


def get_judgment(judgment_id: int) -> Optional[dict]:
    for j in get_all_judgments():
        if j["id"] == judgment_id:
            return j
    return None


def create_judgment(case_number: str, case_title: str, court: str, bench: str, pdf_path: str) -> dict:
    with _lock:
        judgments = get_all_judgments()
        new_id = max((j["id"] for j in judgments), default=0) + 1
        judgment = {
            "id": new_id,
            "case_number": case_number,
            "case_title": case_title,
            "court": court,
            "bench": bench,
            "pdf_path": pdf_path,
            "status": "processing",
            "disposition": "",
            "order_date": "",
            "created_at": datetime.utcnow().isoformat(),
        }
        judgments.append(judgment)
        _write_json(JUDGMENTS_FILE, judgments)
        return judgment


def update_judgment(judgment_id: int, updates: dict):
    with _lock:
        judgments = get_all_judgments()
        for j in judgments:
            if j["id"] == judgment_id:
                j.update(updates)
                break
        _write_json(JUDGMENTS_FILE, judgments)


# ── Tasks ─────────────────────────────────────────────────

def get_all_tasks() -> list:
    return _read_json(TASKS_FILE)


def create_task(task_data: dict) -> dict:
    with _lock:
        tasks = get_all_tasks()
        new_id = max((t["id"] for t in tasks), default=0) + 1
        task_data["id"] = new_id
        task_data["created_at"] = datetime.utcnow().isoformat()
        tasks.append(task_data)
        _write_json(TASKS_FILE, tasks)
        return task_data


def update_task(task_id: int, updates: dict):
    with _lock:
        tasks = get_all_tasks()
        for t in tasks:
            if t["id"] == task_id:
                t.update(updates)
                break
        _write_json(TASKS_FILE, tasks)


def delete_task(task_id: int):
    with _lock:
        tasks = get_all_tasks()
        tasks = [t for t in tasks if t["id"] != task_id]
        _write_json(TASKS_FILE, tasks)


def get_tasks_for_case(case_id: str) -> list:
    return [t for t in get_all_tasks() if t["case_id"] == case_id]
