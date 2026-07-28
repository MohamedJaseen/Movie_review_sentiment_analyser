from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.models import Feedback
from typing import List, Optional

class FeedbackRepository:
    @staticmethod
    def get_by_id(db: Session, feedback_id: int) -> Feedback:
        return db.query(Feedback).filter(Feedback.id == feedback_id).first()

    @staticmethod
    def create(db: Session, feedback_data: dict) -> Feedback:
        db_feedback = Feedback(**feedback_data)
        db.add(db_feedback)
        db.commit()
        db.refresh(db_feedback)
        return db_feedback

    @staticmethod
    def list_feedback(db: Session, skip: int = 0, limit: int = 100) -> List[Feedback]:
        return db.query(Feedback).order_by(desc(Feedback.created_at)).offset(skip).limit(limit).all()

    @staticmethod
    def count_feedback(db: Session) -> int:
        return db.query(Feedback).count()
