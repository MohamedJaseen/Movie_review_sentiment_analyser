import io
import json
import pandas as pd
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models import Prediction, User
from app.schemas import PredictionCreate, PredictionOut, PredictionDetailOut, BatchPredictionOut
from app.repositories import PredictionRepository, AuditRepository
from app.routers.deps import get_current_user
from app.ml import (
    ModelManager, get_xai_explanation, predict_rating,
    detect_emotion, detect_toxicity, detect_spam, detect_language,
    summarize_review, extract_keywords
)
from app.utils.pdf_generator import generate_pdf_report

router = APIRouter(prefix="/api/predictions", tags=["Predictions"])

def run_pipeline(review_text: str, user_id: Optional[int]) -> dict:
    """Helper to run the full NLP & ML analysis pipeline for a review text."""
    # 1. Base Sentiment and Confidence
    pred_label, confidence, proba = ModelManager.predict(review_text)
    sentiment = "Positive" if pred_label == 1 else "Negative"
    
    # 2. Rating Prediction
    rating = predict_rating(proba[1])
    
    # 3. Emotion Detection
    emotion = detect_emotion(review_text, sentiment)
    
    # 4. Toxicity Detection
    toxic_score, is_toxic = detect_toxicity(review_text)
    
    # 5. Spam Detection
    spam_flag = detect_spam(review_text)
    
    # 6. Language Detection
    lang = detect_language(review_text)
    
    # 7. Summarization
    summary = summarize_review(review_text)
    
    # 8. Keyword Extraction
    keywords = extract_keywords(review_text)
    
    return {
        "user_id": user_id,
        "review_text": review_text,
        "sentiment": sentiment,
        "confidence": float(confidence),
        "rating_prediction": rating,
        "emotion": emotion,
        "toxicity_score": toxic_score,
        "spam_flag": spam_flag,
        "language": lang,
        "summarization": summary,
        "keywords": keywords
    }

@router.post("/predict", response_model=PredictionDetailOut)
def predict_single(
    pred_in: PredictionCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    user_id = current_user.id if current_user else None
    
    try:
        pipeline_results = run_pipeline(pred_in.review_text, user_id)
        db_prediction = PredictionRepository.create(db, pipeline_results)
        
        # Explainability metrics
        xai_explanations = get_xai_explanation(pred_in.review_text)
        
        AuditRepository.log_activity(
            db, 
            user_id=user_id, 
            action="PREDICT_SINGLE", 
            details={"prediction_id": db_prediction.id, "sentiment": db_prediction.sentiment}
        )
        
        return {
            "prediction": db_prediction,
            "explanation": xai_explanations
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference pipeline failed: {str(e)}")

@router.post("/batch", response_model=BatchPredictionOut)
def predict_batch(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = file.file.read()
    filename = file.filename.lower()
    
    # Parse file to pandas DataFrame
    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(content))
        elif filename.endswith((".xls", ".xlsx")):
            df = pd.read_excel(io.BytesIO(content))
        elif filename.endswith(".json"):
            df = pd.read_json(io.BytesIO(content))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Please upload CSV, Excel, or JSON.")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse file: {str(e)}")
        
    # Look for review text column
    possible_cols = ["review", "text", "content", "review_text", "body", "reviews"]
    text_column = None
    for col in df.columns:
        if col.lower() in possible_cols:
            text_column = col
            break
            
    if text_column is None:
        # Fall back to first string column
        for col in df.columns:
            if df[col].dtype == object or df[col].dtype == 'string':
                text_column = col
                break
                
    if text_column is None:
        raise HTTPException(status_code=400, detail="Could not find any text column. Column headers should be like 'review' or 'text'.")

    # Limit batch size to 2000 for server safety
    df = df.head(2000)
    
    predictions_created = []
    positive_cnt = 0
    negative_cnt = 0
    neutral_cnt = 0
    failed_cnt = 0
    
    for idx, row in df.iterrows():
        review_text = str(row[text_column]).strip()
        if not review_text or review_text == "nan":
            failed_cnt += 1
            continue
            
        try:
            pipeline_results = run_pipeline(review_text, current_user.id)
            db_prediction = PredictionRepository.create(db, pipeline_results)
            predictions_created.append(db_prediction)
            
            if db_prediction.sentiment == "Positive":
                positive_cnt += 1
            elif db_prediction.sentiment == "Negative":
                negative_cnt += 1
            else:
                neutral_cnt += 1
        except Exception:
            failed_cnt += 1
            
    AuditRepository.log_activity(
        db,
        user_id=current_user.id,
        action="PREDICT_BATCH",
        details={
            "filename": file.filename,
            "total_records": len(df),
            "pos": positive_cnt,
            "neg": negative_cnt,
            "neutral": neutral_cnt,
            "failed": failed_cnt
        }
    )
    
    return {
        "total_records": len(df),
        "positive_count": positive_cnt,
        "negative_count": negative_cnt,
        "neutral_count": neutral_cnt,
        "failed_count": failed_cnt,
        "predictions": predictions_created
    }

@router.get("/history", response_model=List[PredictionOut])
def get_prediction_history(
    sentiment: Optional[str] = Query(None),
    rating: Optional[int] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # If standard User, restrict to their own items; Admins can see all history
    user_filter = None if current_user.role == "Admin" else current_user.id
    
    history = PredictionRepository.list_predictions(
        db,
        user_id=user_filter,
        sentiment=sentiment,
        rating=rating,
        start_date=start_date,
        end_date=end_date,
        search_query=search,
        skip=skip,
        limit=limit
    )
    return history

@router.get("/export")
def export_predictions_report(
    format: str = Query("csv", description="csv, excel, pdf"),
    sentiment: Optional[str] = Query(None),
    rating: Optional[int] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Gather records
    user_filter = None if current_user.role == "Admin" else current_user.id
    records = PredictionRepository.list_predictions(
        db,
        user_id=user_filter,
        sentiment=sentiment,
        rating=rating,
        start_date=start_date,
        end_date=end_date,
        search_query=search,
        skip=0,
        limit=5000  # Max limit for export
    )
    
    if not records:
        raise HTTPException(status_code=400, detail="No predictions found matching export criteria.")
        
    data_list = []
    total_records = len(records)
    pos = 0
    neg = 0
    neutral = 0
    sum_conf = 0.0
    
    for r in records:
        if r.sentiment == "Positive":
            pos += 1
        elif r.sentiment == "Negative":
            neg += 1
        else:
            neutral += 1
        sum_conf += r.confidence
        
        data_list.append({
            "id": r.id,
            "review_text": r.review_text,
            "sentiment": r.sentiment,
            "confidence": r.confidence,
            "rating_prediction": r.rating_prediction,
            "emotion": r.emotion,
            "toxicity_score": r.toxicity_score,
            "spam_flag": r.spam_flag,
            "language": r.language,
            "summarization": r.summarization,
            "keywords": r.keywords,
            "created_at": r.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })
        
    AuditRepository.log_activity(
        db,
        user_id=current_user.id,
        action="EXPORT_REPORT",
        details={"format": format, "total_records": total_records}
    )
    
    # Format exports
    if format == "csv":
        df = pd.DataFrame(data_list)
        stream = io.StringIO()
        df.to_csv(stream, index=False)
        response = Response(content=stream.getvalue(), media_type="text/csv")
        response.headers["Content-Disposition"] = f"attachment; filename=sentiment_report_{datetime.now().strftime('%Y%m%d')}.csv"
        return response
        
    elif format == "excel":
        df = pd.DataFrame(data_list)
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name="Sentiment Reports")
        response = Response(content=output.getvalue(), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        response.headers["Content-Disposition"] = f"attachment; filename=sentiment_report_{datetime.now().strftime('%Y%m%d')}.xlsx"
        return response
        
    elif format == "pdf":
        stats = {
            "total_records": total_records,
            "positive_count": pos,
            "positive_pct": (pos/total_records)*100,
            "negative_count": neg,
            "negative_pct": (neg/total_records)*100,
            "neutral_count": neutral,
            "neutral_pct": (neutral/total_records)*100,
            "avg_confidence": sum_conf / total_records
        }
        pdf_bytes = generate_pdf_report(data_list, stats, current_user.username)
        response = Response(content=pdf_bytes, media_type="application/pdf")
        response.headers["Content-Disposition"] = f"attachment; filename=sentiment_report_{datetime.now().strftime('%Y%m%d')}.pdf"
        return response
        
    else:
        raise HTTPException(status_code=400, detail="Invalid format selected. Choose 'csv', 'excel', or 'pdf'.")

@router.get("/{id}", response_model=PredictionDetailOut)
def get_prediction_by_id(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pred = PredictionRepository.get_by_id(db, id)
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction not found.")
        
    # Check authorization (User can only view their own prediction; Admin can view all)
    if current_user.role != "Admin" and pred.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this prediction report.")
        
    explanation = get_xai_explanation(pred.review_text)
    return {
        "prediction": pred,
        "explanation": explanation
    }
