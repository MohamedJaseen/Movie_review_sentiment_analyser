from sqlalchemy.orm import Session
from sqlalchemy import desc, and_
from app.models import Prediction
from datetime import datetime
from typing import List, Optional

class PredictionRepository:
    @staticmethod
    def get_by_id(db: Session, prediction_id: int) -> Prediction:
        return db.query(Prediction).filter(Prediction.id == prediction_id).first()

    @staticmethod
    def create(db: Session, prediction_data: dict) -> Prediction:
        db_prediction = Prediction(**prediction_data)
        db.add(db_prediction)
        db.commit()
        db.refresh(db_prediction)
        return db_prediction

    @staticmethod
    def list_predictions(
        db: Session,
        user_id: Optional[int] = None,
        sentiment: Optional[str] = None,
        rating: Optional[int] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        search_query: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Prediction]:
        query = db.query(Prediction)

        if user_id is not None:
            query = query.filter(Prediction.user_id == user_id)
        if sentiment:
            query = query.filter(Prediction.sentiment == sentiment)
        if rating is not None:
            query = query.filter(Prediction.rating_prediction == rating)
        if start_date:
            query = query.filter(Prediction.created_at >= start_date)
        if end_date:
            query = query.filter(Prediction.created_at <= end_date)
        if search_query:
            query = query.filter(Prediction.review_text.ilike(f"%{search_query}%"))

        return query.order_by(desc(Prediction.created_at)).offset(skip).limit(limit).all()

    @staticmethod
    def count_predictions(
        db: Session,
        user_id: Optional[int] = None,
        sentiment: Optional[str] = None,
        rating: Optional[int] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        search_query: Optional[str] = None
    ) -> int:
        query = db.query(Prediction)

        if user_id is not None:
            query = query.filter(Prediction.user_id == user_id)
        if sentiment:
            query = query.filter(Prediction.sentiment == sentiment)
        if rating is not None:
            query = query.filter(Prediction.rating_prediction == rating)
        if start_date:
            query = query.filter(Prediction.created_at >= start_date)
        if end_date:
            query = query.filter(Prediction.created_at <= end_date)
        if search_query:
            query = query.filter(Prediction.review_text.ilike(f"%{search_query}%"))

        return query.count()
