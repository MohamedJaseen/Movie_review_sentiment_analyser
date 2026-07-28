import os
import pickle
import logging
from app.config import settings

logger = logging.getLogger("uvicorn.error")

class ModelManager:
    _model = None
    _scaler = None

    @classmethod
    def get_model_and_scaler(cls):
        if cls._model is not None and cls._scaler is not None:
            return cls._model, cls._scaler

        # Try multiple paths to find model.pkl and scaler.pkl
        candidate_paths = [
            # Config-based paths
            (settings.MODEL_PATH, settings.SCALER_PATH),
            # Direct parent directory (running from backend/)
            ("../model.pkl", "../scaler.pkl"),
            # Same directory (running from root/)
            ("model.pkl", "scaler.pkl"),
            # Absolute workspace directory candidate
            ("c:/Users/lenovo/Downloads/Movie_Review_Sentiment_Analysis/model.pkl", 
             "c:/Users/lenovo/Downloads/Movie_Review_Sentiment_Analysis/scaler.pkl")
        ]

        model_loaded = False
        scaler_loaded = False

        for model_cand, scaler_cand in candidate_paths:
            try:
                if os.path.exists(model_cand) and os.path.exists(scaler_cand):
                    with open(model_cand, "rb") as f:
                        cls._model = pickle.load(f)
                    with open(scaler_cand, "rb") as f:
                        cls._scaler = pickle.load(f)
                    logger.info(f"Successfully loaded model from {model_cand} and scaler from {scaler_cand}")
                    model_loaded = True
                    scaler_loaded = True
                    break
            except Exception as e:
                logger.warning(f"Failed to load from candidate ({model_cand}, {scaler_cand}): {str(e)}")

        if not model_loaded or not scaler_loaded:
            raise FileNotFoundError(
                f"Could not find or load model.pkl and scaler.pkl from any candidate path. "
                f"Please ensure they exist in the root folder."
            )

        return cls._model, cls._scaler

    @classmethod
    def predict(cls, text: str):
        model, scaler = cls.get_model_and_scaler()
        # Scale review text
        scaled_text = scaler.transform([text]).toarray()
        # Predict class (0 = Negative, 1 = Positive)
        prediction = model.predict(scaled_text)[0]
        # Predict probability
        proba = model.predict_proba(scaled_text)[0]
        
        # Determine confidence and probability score
        confidence = proba[1] if prediction == 1 else proba[0]
        
        return prediction, confidence, proba
