import re
from typing import List, Dict, Any, Tuple
from langdetect import detect
from nltk.corpus import stopwords
from app.ml.model_manager import ModelManager

# Lexicons for Emotion Detection
EMOTION_LEXICON = {
    "Joy": {"happy", "joy", "amazing", "fantastic", "glad", "excited", "wonderful", "great", "excellent", "fun", "delight", "cheerful", "smile", "laugh"},
    "Anger": {"angry", "mad", "hate", "worst", "awful", "terrible", "furious", "annoyed", "garbage", "trash", "bad", "disgusting", "waste", "irritate"},
    "Sadness": {"sad", "depressed", "disappointed", "sorrow", "lonely", "unhappy", "tragic", "grief", "cry", "pity", "unfortunately", "tear", "failure"},
    "Fear": {"fear", "scared", "afraid", "terrifying", "panic", "worry", "dread", "horror", "creepy", "spooky", "anxious", "frightened", "ghost"},
    "Surprise": {"surprise", "shocked", "unexpected", "sudden", "wow", "twist", "logic", "guess", "mind-blowing", "astonishing", "incredible"},
    "Love": {"love", "adore", "cherish", "sweet", "passion", "romantic", "heart", "beloved", "caring", "fondness"}
}

# Lexicon for Toxicity Detection
TOXIC_WORDS = {
    "fuck", "shit", "bitch", "asshole", "bastard", "cunt", "dick", "pussy", "idiot", "stupid", "moron", "dumb", "jerk", "pathetic", "suck"
}

# Lexicon for Spam Detection
SPAM_TRIGGERS = {
    "click here", "buy now", "make money", "discount", "promo", "free trial", "earn money", "visit website", "subscribe", "limited offer"
}

def predict_rating(proba_positive: float) -> int:
    """Predicts a star rating from 1 to 5 based on positive sentiment probability."""
    if proba_positive <= 0.15:
        return 1
    elif proba_positive <= 0.35:
        return 2
    elif proba_positive <= 0.65:
        return 3
    elif proba_positive <= 0.85:
        return 4
    else:
        return 5

def detect_emotion(text: str, predicted_sentiment: str) -> str:
    """Heuristic emotion detector using word intersections."""
    words = set(re.sub(r'[^\w\s]', '', text.lower()).split())
    scores = {emotion: len(words.intersection(lexicon)) for emotion, lexicon in EMOTION_LEXICON.items()}
    
    max_emotion = max(scores, key=scores.get)
    if scores[max_emotion] > 0:
        return max_emotion
    
    # Fallback default based on predicted sentiment
    if predicted_sentiment == "Positive":
        return "Joy"
    elif predicted_sentiment == "Negative":
        return "Sadness"
    else:
        return "Surprise"

def detect_toxicity(text: str) -> Tuple[float, bool]:
    """Calculates toxic word density and returns a toxicity score and flag."""
    words = re.sub(r'[^\w\s]', '', text.lower()).split()
    if not words:
        return 0.0, False
    
    toxic_count = sum(1 for w in words if w in TOXIC_WORDS)
    score = toxic_count / len(words)
    # Scale score to 0.0 - 1.0 (clamped)
    scaled_score = min(score * 10, 1.0)
    return float(scaled_score), scaled_score > 0.2

def detect_spam(text: str) -> bool:
    """Heuristic spam detector inspecting URLs, trigrams, and word repetition."""
    lower_text = text.lower()
    
    # Trigger checks
    for trigger in SPAM_TRIGGERS:
        if trigger in lower_text:
            return True
            
    # URL checking
    if re.search(r'https?://\S+|www\.\S+|\.com|\.net|\.org', lower_text):
        return True
        
    words = lower_text.split()
    if len(words) < 5:
        return False
        
    # Repetitive check (unique words / total words ratio)
    unique_ratio = len(set(words)) / len(words)
    if unique_ratio < 0.4:
        return True
        
    return False

def detect_language(text: str) -> str:
    """Identifies the review language with fallback to 'en'."""
    try:
        lang = detect(text)
        return lang
    except Exception:
        return "en"

def summarize_review(text: str) -> str:
    """Heuristically extracts the most important sentence in the review."""
    # Split text by punctuation marks (period, question, exclamation)
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    if len(sentences) <= 1:
        return text
        
    # Simple word weight based sentence ranking (exclude common words)
    try:
        stop_words = set(stopwords.words('english'))
    except Exception:
        stop_words = set()
        
    words = re.sub(r'[^\w\s]', '', text.lower()).split()
    word_freqs = {}
    for w in words:
        if w not in stop_words and len(w) > 2:
            word_freqs[w] = word_freqs.get(w, 0) + 1
            
    sentence_scores = []
    for s in sentences:
        s_words = re.sub(r'[^\w\s]', '', s.lower()).split()
        score = sum(word_freqs.get(w, 0) for w in s_words if w in word_freqs)
        # Normalize by length slightly to avoid just choosing the longest sentence
        norm_score = score / (len(s_words) + 1)
        sentence_scores.append((s, norm_score))
        
    # Return best sentence
    best_sentence = max(sentence_scores, key=lambda x: x[1])[0]
    return best_sentence

def extract_keywords(text: str) -> str:
    """Extracts top keywords based on term frequency."""
    try:
        stop_words = set(stopwords.words('english'))
    except Exception:
        stop_words = set()
        
    words = re.sub(r'[^\w\s]', '', text.lower()).split()
    filtered_words = [w for w in words if w not in stop_words and len(w) > 3]
    
    freqs = {}
    for w in filtered_words:
        freqs[w] = freqs.get(w, 0) + 1
        
    sorted_freqs = sorted(freqs.items(), key=lambda x: x[1], reverse=True)
    top_keywords = [w[0] for w in sorted_freqs[:5]]
    return ", ".join(top_keywords) if top_keywords else "movie, review"
