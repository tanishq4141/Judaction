from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import judgments, tasks

app = FastAPI(title="JudicialAction AI", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(judgments.router, prefix="/api/v1/judgments", tags=["judgments"])
app.include_router(tasks.router, prefix="/api/v1/tasks", tags=["tasks"])

@app.get("/health")
def health_check():
    return {"status": "ok"}
