import re
import nltk
from nltk.corpus import stopwords
from typing import List, Dict, Any
from app.ml.model_manager import ModelManager

# Ensure stopwords are available
try:
    stop_words = set(stopwords.words('english'))
except Exception:
    import nltk
    nltk.download('stopwords')
    stop_words = set(stopwords.words('english'))

def clean_and_tokenize(text: str) -> List[str]:
    # Remove special characters, keep words
    cleaned = re.sub(r'[^\w\s]', '', text.lower())
    words = cleaned.split()
    # Filter stopwords
    filtered_words = [w for w in words if w not in stop_words and len(w) > 1]
    return list(set(filtered_words))  # Unique words

def get_xai_explanation(text: str) -> Dict[str, Any]:
    model, scaler = ModelManager.get_model_and_scaler()
    
    # 1. Run prediction
    prediction_label, confidence, proba = ModelManager.predict(text)
    sentiment_str = "Positive" if prediction_label == 1 else "Negative"
    
    # 2. Get explainability features
    feature_names = scaler.get_feature_names_out()
    coefficients = model.coef_[0]
    vocabulary = scaler.vocabulary_
    
    words_in_text = clean_and_tokenize(text)
    
    positive_words = []
    negative_words = []
    
    for word in words_in_text:
        if word in vocabulary:
            idx = vocabulary[word]
            weight = coefficients[idx]
            word_weight = {"word": word, "weight": float(weight)}
            if weight > 0:
                positive_words.append(word_weight)
            elif weight < 0:
                negative_words.append(word_weight)
                
    # Sort by absolute weight value desc
    positive_words = sorted(positive_words, key=lambda x: x["weight"], reverse=True)
    negative_words = sorted(negative_words, key=lambda x: abs(x["weight"]), reverse=True)
    
    # 3. Formulate the explanation reason
    pos_top = [w["word"] for w in positive_words[:3]]
    neg_top = [w["word"] for w in negative_words[:3]]
    
    reason = ""
    if sentiment_str == "Positive":
        if pos_top:
            reason = f"The review contains strong positive expressions such as '{', '.join(pos_top)}', driving a Positive classification with {confidence*100:.2f}% confidence."
        else:
            reason = f"The review text exhibits an overall positive tone, resulting in a Positive prediction with {confidence*100:.2f}% confidence."
    else:
        if neg_top:
            reason = f"The review contains negative expressions such as '{', '.join(neg_top)}', driving a Negative classification with {confidence*100:.2f}% confidence."
        else:
            reason = f"The review text exhibits an overall negative tone, resulting in a Negative prediction with {confidence*100:.2f}% confidence."
            
    return {
        "prediction": sentiment_str,
        "confidence": float(confidence),
        "probability_score": float(proba[1]),  # Probability of Positive class
        "top_positive_words": positive_words[:5],
        "top_negative_words": negative_words[:5],
        "reason": reason
    }
