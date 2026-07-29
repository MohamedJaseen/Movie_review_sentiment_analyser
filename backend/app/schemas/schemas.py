from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime

# ================= USER SCHEMAS =================
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr

class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=100)

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None

class UserOut(UserBase):
    id: int
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

# ================= EXPLAINABILITY SCHEMAS =================
class XAIWordWeight(BaseModel):
    word: str
    weight: float

class XAIExplanation(BaseModel):
    prediction: str
    confidence: float
    probability_score: float
    top_positive_words: List[XAIWordWeight]
    top_negative_words: List[XAIWordWeight]
    reason: str

# ================= PREDICTION SCHEMAS =================
class PredictionBase(BaseModel):
    review_text: str

class PredictionCreate(PredictionBase):
    pass

class PredictionOut(BaseModel):
    id: int
    review_text: str
    sentiment: str
    confidence: float
    rating_prediction: int
    emotion: Optional[str] = None
    toxicity_score: Optional[float] = None
    spam_flag: bool
    language: Optional[str] = None
    summarization: Optional[str] = None
    keywords: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PredictionDetailOut(BaseModel):
    prediction: PredictionOut
    explanation: XAIExplanation

class BatchPredictionOut(BaseModel):
    total_records: int
    positive_count: int
    negative_count: int
    neutral_count: int
    failed_count: int
    predictions: List[PredictionOut]

# ================= FEEDBACK SCHEMAS =================
class FeedbackCreate(BaseModel):
    prediction_id: int
    corrected_sentiment: str
    comments: Optional[str] = None

class FeedbackOut(BaseModel):
    id: int
    prediction_id: int
    user_id: Optional[int] = None
    original_sentiment: str
    predicted_sentiment: str
    corrected_sentiment: str
    comments: Optional[str] = None
    is_analyzed: bool
    created_at: datetime

    class Config:
        from_attributes = True

# ================= CHAT ASSISTANT SCHEMAS =================
class ChatQuery(BaseModel):
    message: str
    chat_history: List[Dict[str, str]] = []  # List of {"role": "user/assistant", "content": "text"}

class ChatResponse(BaseModel):
    response: str

# ================= DASHBOARD SCHEMAS =================
class KpiCard(BaseModel):
    total_users: int
    total_predictions: int
    positive_reviews: int
    negative_reviews: int
    neutral_reviews: int
    average_confidence: float
    active_users: int
    feedback_count: int

class ChartPoint(BaseModel):
    label: str
    value: float

class DashboardOverviewOut(BaseModel):
    kpis: KpiCard
    sentiment_distribution: List[ChartPoint]
    daily_prediction_trend: List[ChartPoint]
    user_growth: List[ChartPoint]
    model_accuracy: float
    recent_predictions: List[PredictionOut]
    recent_activities: List[Dict[str, Any]]

    model_config = ConfigDict(protected_namespaces=())
