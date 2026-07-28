import nltk
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import auth, predictions, feedback, users, dashboard, assistant

# Download necessary NLTK datasets on startup
try:
    nltk.download('stopwords', quiet=True)
    nltk.download('vader_lexicon', quiet=True)
except Exception as e:
    logging.warning(f"Could not download NLTK data: {str(e)}")

# Create SQLAlchemy DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Enterprise Movie Sentiment Analysis API",
    description="Layered Enterprise AI platform with Advanced NLP, Explainable AI (XAI), and Dashboard Analytics.",
    version="1.0.0"
)

# CORS configurations for React client communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Attach Routers
app.include_router(auth.router)
app.include_router(predictions.router)
app.include_router(feedback.router)
app.include_router(users.router)
app.include_router(dashboard.router)
app.include_router(assistant.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Movie Review Sentiment Analysis API",
        "docs": "/docs",
        "xai_model": "Logistic Regression with TF-IDF Vectorizer"
    }
