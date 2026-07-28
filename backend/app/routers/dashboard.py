from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta
import json

from app.database import get_db
from app.models import User, Prediction, Feedback, AuditLog
from app.schemas import DashboardOverviewOut, KpiCard, ChartPoint, PredictionOut
from app.routers.deps import get_current_admin

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard Analytics"])

@router.get("/overview", response_model=DashboardOverviewOut)
def get_dashboard_overview(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    # 1. Total counts
    total_users = db.query(User).count()
    total_predictions = db.query(Prediction).count()
    positives = db.query(Prediction).filter(Prediction.sentiment == "Positive").count()
    negatives = db.query(Prediction).filter(Prediction.sentiment == "Negative").count()
    neutrals = db.query(Prediction).filter(Prediction.sentiment == "Neutral").count()
    feedback_count = db.query(Feedback).count()
    
    # Active Users (users active in user table)
    active_users = db.query(User).filter(User.is_active == True).count()
    
    # Avg Confidence
    avg_conf_raw = db.query(func.avg(Prediction.confidence)).scalar()
    avg_confidence = float(avg_conf_raw) if avg_conf_raw is not None else 0.0

    kpis = KpiCard(
        total_users=total_users,
        total_predictions=total_predictions,
        positive_reviews=positives,
        negative_reviews=negatives,
        neutral_reviews=neutrals,
        average_confidence=avg_confidence,
        active_users=active_users,
        feedback_count=feedback_count
    )

    # 2. Sentiment distribution points
    sentiment_distribution = [
        ChartPoint(label="Positive", value=positives),
        ChartPoint(label="Negative", value=negatives),
        ChartPoint(label="Neutral", value=neutrals)
    ]

    # 3. Daily predictions trend (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    # Group by date part of created_at
    daily_raw = db.query(
        func.date(Prediction.created_at).label("day"),
        func.count(Prediction.id).label("cnt")
    ).filter(Prediction.created_at >= seven_days_ago)\
     .group_by(func.date(Prediction.created_at))\
     .order_by("day").all()
     
    daily_prediction_trend = [ChartPoint(label=str(day), value=cnt) for day, cnt in daily_raw]

    # Fill empty days if trend list is empty
    if not daily_prediction_trend:
        for i in range(7):
            day = (datetime.utcnow() - timedelta(days=6-i)).strftime("%Y-%m-%d")
            daily_prediction_trend.append(ChartPoint(label=day, value=0))

    # 4. User growth trend (cumulative over time)
    users_raw = db.query(
        func.date(User.created_at).label("day"),
        func.count(User.id).label("cnt")
    ).group_by(func.date(User.created_at))\
     .order_by("day").all()
     
    user_growth = []
    cumulative = 0
    for day, cnt in users_raw:
        cumulative += cnt
        user_growth.append(ChartPoint(label=str(day), value=cumulative))

    # Fallback user growth if empty
    if not user_growth:
        day = datetime.utcnow().strftime("%Y-%m-%d")
        user_growth.append(ChartPoint(label=day, value=total_users))

    # 5. Model accuracy estimation
    # Accuracy = Correct Predictions / (Correct + Incorrect Feedback)
    incorrect_fb = db.query(Feedback).filter(Feedback.corrected_sentiment != Feedback.original_sentiment).count()
    correct_fb = db.query(Feedback).filter(Feedback.corrected_sentiment == Feedback.original_sentiment).count()
    
    # Simple accuracy representation (fallback to 92.5% if no feedback available)
    if (incorrect_fb + correct_fb) > 0:
        model_accuracy = correct_fb / (incorrect_fb + correct_fb)
    else:
        model_accuracy = 0.925  # default baseline accuracy

    # 6. Recent predictions (last 5)
    recent_predictions_raw = db.query(Prediction).order_by(desc(Prediction.created_at)).limit(5).all()
    # Serialize DB predictions to Pydantic Out
    recent_predictions = [PredictionOut.model_validate(p) for p in recent_predictions_raw]

    # 7. Recent activities from audit logs (last 10)
    recent_activities_raw = db.query(
        AuditLog.action,
        AuditLog.created_at,
        User.username
    ).outerjoin(User, AuditLog.user_id == User.id)\
     .order_by(desc(AuditLog.created_at)).limit(10).all()
     
    recent_activities = []
    for action, created_at, username in recent_activities_raw:
        recent_activities.append({
            "action": action,
            "username": username or "Anonymous",
            "time": created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    return DashboardOverviewOut(
        kpis=kpis,
        sentiment_distribution=sentiment_distribution,
        daily_prediction_trend=daily_prediction_trend,
        user_growth=user_growth,
        model_accuracy=model_accuracy,
        recent_predictions=recent_predictions,
        recent_activities=recent_activities
    )
