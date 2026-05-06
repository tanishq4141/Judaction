from sqlalchemy import Column, String, Integer, DateTime
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Judgment(Base):
    __tablename__ = "judgments"

    id = Column(Integer, primary_key=True, index=True)
    case_number = Column(String, index=True)
    case_title = Column(String)
    court = Column(String)
    bench = Column(String)
    order_date = Column(DateTime)
    judgment_date = Column(DateTime)
    disposition = Column(String)
    pdf_s3_key = Column(String)
    extraction_record_s3_key = Column(String)
    status = Column(String, default="processing")
    created_at = Column(DateTime, default=datetime.utcnow)

class ExtractionRecord(Base):
    __tablename__ = "extraction_records"
    id = Column(Integer, primary_key=True, index=True)
    judgment_id = Column(Integer) # ForeignKey in full implementation
    # other fields as JSONB depending on the database choice (Postgres)
    # raw_text, structured_fields, bounding_boxes, confidence_scores, extractor_version
    created_at = Column(DateTime, default=datetime.utcnow)

class Party(Base):
    __tablename__ = "parties"
    id = Column(Integer, primary_key=True, index=True)
    judgment_id = Column(Integer)
    name = Column(String)
    role = Column(String) # petitioner/respondent
    department = Column(String, nullable=True)

import enum
from sqlalchemy import Enum

class TaskStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    UNDER_PROGRESS = "UNDER_PROGRESS"
    REVIEW = "REVIEW"
    COMPLETED = "COMPLETED"

class Task(Base):
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True, index=True)
    judgment_id = Column(Integer)
    case_id = Column(String, index=True)
    department = Column(String, index=True)
    description = Column(String)
    deadline = Column(DateTime, nullable=True)
    status = Column(Enum(TaskStatus), default=TaskStatus.PENDING)
    created_at = Column(DateTime, default=datetime.utcnow)
