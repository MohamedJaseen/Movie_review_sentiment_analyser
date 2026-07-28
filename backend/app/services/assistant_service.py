from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import Prediction
from app.ml.explainability import get_xai_explanation, clean_and_tokenize
from typing import List, Dict, Any

class AssistantService:
    @staticmethod
    def answer_query(db: Session, user_id: int, query: str) -> str:
        q_lower = query.lower()

        # 1. ROUTE: Explain prediction or "Why is this review negative/positive?"
        if "explain" in q_lower or "why is" in q_lower or "why did" in q_lower:
            # Find the user's last prediction
            last_pred = db.query(Prediction).filter(
                Prediction.user_id == user_id
            ).order_by(Prediction.created_at.desc()).first()

            if not last_pred:
                # Fallback to any last prediction in the system
                last_pred = db.query(Prediction).order_by(Prediction.created_at.desc()).first()

            if not last_pred:
                return "You haven't made any reviews yet. Please submit a movie review first, and I will explain it for you!"

            # Calculate XAI weights
            xai = get_xai_explanation(last_pred.review_text)
            
            explanation_md = (
                f"### Analysis of Review #{last_pred.id}\n\n"
                f"**Review Text:** *\"{last_pred.review_text}\"*\n\n"
                f"- **Classification:** **{last_pred.sentiment}**\n"
                f"- **Confidence Score:** `{last_pred.confidence * 100:.2f}%`\n"
                f"- **Rating Prediction:** `{last_pred.rating_prediction} Stars`\n"
                f"- **Primary Emotion:** `{last_pred.emotion}`\n\n"
                f"#### Word Contribution (XAI feature importance):\n"
            )
            
            if xai["top_positive_words"]:
                pos_list = ", ".join([f"`{w['word']}` (+{w['weight']:.2f})" for w in xai["top_positive_words"][:3]])
                explanation_md += f"- **Positive Contributors:** {pos_list}\n"
            if xai["top_negative_words"]:
                neg_list = ", ".join([f"`{w['word']}` ({w['weight']:.2f})" for w in xai["top_negative_words"][:3]])
                explanation_md += f"- **Negative Contributors:** {neg_list}\n"
                
            explanation_md += f"\n**Reasoning:** {xai['reason']}"
            return explanation_md

        # 2. ROUTE: Summarize reviews or show stats
        if "summarize" in q_lower or "summary" in q_lower or "statistics" in q_lower or "trends" in q_lower:
            total = db.query(Prediction).count()
            if total == 0:
                return "The prediction history is empty. Submit some movie reviews to generate stats!"

            positives = db.query(Prediction).filter(Prediction.sentiment == "Positive").count()
            negatives = db.query(Prediction).filter(Prediction.sentiment == "Negative").count()
            neutrals = db.query(Prediction).filter(Prediction.sentiment == "Neutral").count()
            avg_conf = db.query(func.avg(Prediction.confidence)).scalar() or 0.0
            avg_rating = db.query(func.avg(Prediction.rating_prediction)).scalar() or 0.0

            summary_md = (
                f"### Executive Review Summary\n\n"
                f"Here is a summary of all **{total}** movie reviews analyzed in the system:\n\n"
                f"| Sentiment | Count | Percentage |\n"
                f"|---|---|---|\n"
                f"| 🟢 Positive | {positives} | {(positives/total)*100:.1f}% |\n"
                f"| 🔴 Negative | {negatives} | {(negatives/total)*100:.1f}% |\n"
                f"| ⚪ Neutral | {neutrals} | {(neutrals/total)*100:.1f}% |\n\n"
                f"- **Average Sentiment Rating:** `{avg_rating:.1f} / 5.0 Stars`\n"
                f"- **System Average Confidence:** `{avg_conf * 100:.2f}%`\n\n"
                f"Overall, the dataset has a **{'mostly positive' if positives >= negatives else 'mostly negative'}** tone."
            )
            return summary_md

        # 3. ROUTE: Most common complaints
        if "complaint" in q_lower or "negative word" in q_lower or "hate" in q_lower or "worst" in q_lower:
            neg_reviews = db.query(Prediction).filter(Prediction.sentiment == "Negative").limit(20).all()
            if not neg_reviews:
                return "I couldn't find any negative reviews in the database to extract complaints from!"

            # Extract top words in negative reviews
            word_freqs = {}
            for r in neg_reviews:
                words = clean_and_tokenize(r.review_text)
                for w in words:
                    word_freqs[w] = word_freqs.get(w, 0) + 1

            sorted_freqs = sorted(word_freqs.items(), key=lambda x: x[1], reverse=True)[:5]
            complaints_list = "\n".join([f"1. `{w[0]}` (appears {w[1]} times in negative reviews)" for w in sorted_freqs])
            
            return (
                f"### Most Common Complaints & Negative Signals\n\n"
                f"Based on recent negative reviews, these terms had the strongest impact on the negative classifications:\n\n"
                f"{complaints_list}\n\n"
                f"These indicate common themes like pacing issues, bad writing, or poor character development."
            )

        # 4. ROUTE: Most appreciated features
        if "appreciat" in q_lower or "positive word" in q_lower or "love" in q_lower or "best" in q_lower or "feature" in q_lower:
            pos_reviews = db.query(Prediction).filter(Prediction.sentiment == "Positive").limit(20).all()
            if not pos_reviews:
                return "I couldn't find any positive reviews in the database to analyze!"

            # Extract top words in positive reviews
            word_freqs = {}
            for r in pos_reviews:
                words = clean_and_tokenize(r.review_text)
                for w in words:
                    word_freqs[w] = word_freqs.get(w, 0) + 1

            sorted_freqs = sorted(word_freqs.items(), key=lambda x: x[1], reverse=True)[:5]
            appreciated_list = "\n".join([f"1. `{w[0]}` (appears {w[1]} times in positive reviews)" for w in sorted_freqs])

            return (
                f"### Top Appreciated Elements\n\n"
                f"Based on recent positive reviews, these words highlight the strengths and features users appreciate:\n\n"
                f"{appreciated_list}\n\n"
                f"This indicates high praise for cinematography, strong acting performances, or an engaging plot."
            )

        # 5. Default Fallback
        return (
            "Hello! I am your **Enterprise AI Chat Assistant**. You can ask me questions about predictions and analytics, such as:\n\n"
            "- *'Why is my last review negative?'* or *'Explain this prediction'*\n"
            "- *'Summarize all reviews in the system.'*\n"
            "- *'What are the most common complaints?'*\n"
            "- *'Which features are most appreciated in the reviews?'*\n\n"
            "How can I assist you with your review analytics today?"
        )
