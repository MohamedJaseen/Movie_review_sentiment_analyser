import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { API_URL } from '../config';
import { 
  Check, 
  X, 
  HelpCircle, 
  ThumbsUp, 
  ThumbsDown, 
  Cpu, 
  Activity, 
  AlertTriangle,
  FileText
} from 'lucide-react';

interface WordWeight {
  word: string;
  weight: number;
}

interface PredictionData {
  prediction: {
    id: number;
    review_text: string;
    sentiment: string;
    confidence: number;
    rating_prediction: number;
    emotion: string;
    toxicity_score: number;
    spam_flag: boolean;
    language: string;
    summarization: string;
    keywords: string;
  };
  explanation: {
    prediction: string;
    confidence: number;
    probability_score: number;
    top_positive_words: WordWeight[];
    top_negative_words: WordWeight[];
    reason: string;
  };
}

export const Predict: React.FC = () => {
  const { token } = useAuth();
  const [reviewText, setReviewText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionData | null>(null);
  
  // Feedback States
  const [feedbackSuccess, setFeedbackSuccess] = useState<boolean>(false);
  const [showFeedbackForm, setShowFeedbackForm] = useState<boolean>(false);
  const [correctedSentiment, setCorrectedSentiment] = useState<string>('Positive');
  const [feedbackComment, setFeedbackComment] = useState<string>('');

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setFeedbackSuccess(false);
    setShowFeedbackForm(false);

    try {
      const res = await fetch(`${API_URL}/api/predictions/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ review_text: reviewText }),
      });

      if (!res.ok) {
        throw new Error('Prediction API failed');
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError('Failed to run sentiment model inference. Check API connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleFeedback = async (isCorrect: boolean) => {
    if (!result) return;

    if (isCorrect) {
      // Direct submit feedback correct
      try {
        const res = await fetch(`${API_URL}/api/feedback/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token ? `Bearer ${token}` : '',
          },
          body: JSON.stringify({
            prediction_id: result.prediction.id,
            corrected_sentiment: result.prediction.sentiment,
            comments: 'Auto-submitted as correct prediction.',
          }),
        });

        if (res.ok) {
          setFeedbackSuccess(true);
        }
      } catch (err) {
        console.error('Error submitting feedback:', err);
      }
    } else {
      setShowFeedbackForm(true);
    }
  };

  const submitIncorrectFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result) return;

    try {
      const res = await fetch(`${API_URL}/api/feedback/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          prediction_id: result.prediction.id,
          corrected_sentiment: correctedSentiment,
          comments: feedbackComment,
        }),
      });

      if (res.ok) {
        setFeedbackSuccess(true);
        setShowFeedbackForm(false);
      }
    } catch (err) {
      console.error('Error submitting feedback:', err);
    }
  };

  return (
    <Layout>
      <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1fr' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Left Side: Form Input */}
        <div className="card" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Cpu size={18} color="var(--color-primary)" />
            Predict Movie Review Sentiment
          </h3>
          <form onSubmit={handlePredict}>
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Review Text</label>
              <textarea
                className="form-input"
                style={{ width: '100%', minHeight: '180px', resize: 'vertical', lineHeight: '1.5' }}
                placeholder="Type or paste a movie review here (e.g., 'The plot was absolutely fantastic, the actors did an amazing job...')"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Analyzing with XAI...' : 'Run Sentiment Classifier'}
            </button>
          </form>

          {error && (
            <div style={{ marginTop: '1.25rem', backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: 'var(--color-danger)', borderRadius: '8px', padding: '0.75rem', fontSize: '0.85rem' }}>
              {error}
            </div>
          )}
        </div>

        {/* Right Side: Detailed Predictions / XAI / NLP */}
        {result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* 1. Main prediction card */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '1.25rem', width: '100%' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>Classification Results</span>
                <span style={{ marginLeft: 'auto' }} className={`badge badge-${result.prediction.sentiment.toLowerCase()}`}>
                  {result.prediction.sentiment}
                </span>
              </div>

              <div className="meter-container">
                <div className="meter-header">
                  <span>Classifier Confidence</span>
                  <span>{(result.prediction.confidence * 100).toFixed(2)}%</span>
                </div>
                <div className="meter-track">
                  <div className="meter-fill" style={{ width: `${result.prediction.confidence * 100}%` }}></div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Predicted Rating</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-warning)' }}>
                    {'★'.repeat(result.prediction.rating_prediction)}
                    {'☆'.repeat(5 - result.prediction.rating_prediction)}
                  </span>
                </div>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Detected Emotion</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{result.prediction.emotion}</span>
                </div>
              </div>
            </div>

            {/* 2. Explainable AI Card */}
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={16} color="var(--color-primary)" />
                Explainable AI (XAI) Coefficients
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                {result.explanation.reason}
              </p>

              {/* Positive Contributors */}
              {result.explanation.top_positive_words.length > 0 && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-success)', textTransform: 'uppercase' }}>Top Positive Words</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.25rem' }}>
                    {result.explanation.top_positive_words.map((w, i) => (
                      <span key={i} style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '0.25rem 0.5rem', borderRadius: '6px', fontSize: '0.8rem' }}>
                        {w.word} (+{w.weight.toFixed(2)})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Negative Contributors */}
              {result.explanation.top_negative_words.length > 0 && (
                <div style={{ marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-danger)', textTransform: 'uppercase' }}>Top Negative Words</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.25rem' }}>
                    {result.explanation.top_negative_words.map((w, i) => (
                      <span key={i} style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '0.25rem 0.5rem', borderRadius: '6px', fontSize: '0.8rem' }}>
                        {w.word} ({w.weight.toFixed(2)})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Advanced NLP details */}
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={16} color="var(--color-primary)" />
                Advanced NLP Insights
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
                <div>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Keywords: </span>
                  <span style={{ color: 'var(--text-primary)' }}>{result.prediction.keywords || 'None'}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Review Summary: </span>
                  <span style={{ color: 'var(--text-primary)', fontStyle: 'italic' }}>"{result.prediction.summarization}"</span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Toxicity: </span>
                    <span style={{ color: result.prediction.toxicity_score > 0.3 ? 'var(--color-danger)' : 'var(--text-primary)' }}>
                      {(result.prediction.toxicity_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Spam Review: </span>
                    <span>{result.prediction.spam_flag ? '⚠️ Yes (Flagged)' : '✅ No'}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Language: </span>
                    <span style={{ textTransform: 'uppercase' }}>{result.prediction.language}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Feedback loop card */}
            <div className="card" style={{ border: '1px dashed var(--color-primary)' }}>
              {!feedbackSuccess ? (
                <div>
                  <p style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <HelpCircle size={16} color="var(--color-primary)" />
                    Was this prediction correct?
                  </p>
                  
                  {!showFeedbackForm ? (
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <button onClick={() => handleFeedback(true)} className="btn btn-secondary" style={{ flex: 1, gap: '0.25rem' }}>
                        <ThumbsUp size={14} color="var(--color-success)" /> Yes
                      </button>
                      <button onClick={() => handleFeedback(false)} className="btn btn-secondary" style={{ flex: 1, gap: '0.25rem' }}>
                        <ThumbsDown size={14} color="var(--color-danger)" /> No
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={submitIncorrectFeedback} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: '0.75rem' }}>What was the correct sentiment?</label>
                        <select 
                          className="form-input" 
                          value={correctedSentiment} 
                          onChange={(e) => setCorrectedSentiment(e.target.value)}
                        >
                          <option value="Positive">Positive</option>
                          <option value="Negative">Negative</option>
                          <option value="Neutral">Neutral</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: '0.75rem' }}>Optional Comments</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="e.g. It was mixed rather than purely negative" 
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '0.5rem' }}>Submit Correction</button>
                        <button type="button" onClick={() => setShowFeedbackForm(false)} className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}>Cancel</button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-success)', fontSize: '0.9rem', fontWeight: 600 }}>
                  <Check size={18} />
                  Thank you! Your feedback has been stored to retrain future model versions.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};
