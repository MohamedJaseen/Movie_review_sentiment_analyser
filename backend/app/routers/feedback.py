from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.schemas import FeedbackCreate, FeedbackOut
from app.repositories import FeedbackRepository, PredictionRepository, AuditRepository
from app.routers.deps import get_current_user, get_current_admin
from app.models import User

router = APIRouter(prefix="/api/feedback", tags=["Feedback Loop"])

@router.post("/", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    fb_in: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Validate prediction exists
    pred = PredictionRepository.get_by_id(db, fb_in.prediction_id)
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction record not found.")
        
    feedback_data = {
        "prediction_id": fb_in.prediction_id,
        "user_id": current_user.id,
        "original_sentiment": pred.sentiment,
        "predicted_sentiment": pred.sentiment,
        "corrected_sentiment": fb_in.corrected_sentiment,
        "comments": fb_in.comments,
        "is_analyzed": False
    }
    
    db_feedback = FeedbackRepository.create(db, feedback_data)
    
    AuditRepository.log_activity(
        db,
        user_id=current_user.id,
        action="SUBMIT_FEEDBACK",
        details={"feedback_id": db_feedback.id, "prediction_id": pred.id}
    )
    
    return db_feedback

@router.get("/", response_model=List[FeedbackOut])
def get_all_feedback(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    return FeedbackRepository.list_feedback(db, skip=skip, limit=limit)
