import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { API_URL } from '../config';
import { Search, Filter, Download, History, Star } from 'lucide-react';

interface PredictionRow {
  id: number;
  review_text: string;
  sentiment: string;
  confidence: number;
  rating_prediction: number;
  emotion: string;
  spam_flag: boolean;
  created_at: string;
}

export const UserDashboard: React.FC = () => {
  const { token } = useAuth();
  const [history, setHistory] = useState<PredictionRow[]>([]);
  const [search, setSearch] = useState<string>('');
  const [sentiment, setSentiment] = useState<string>('');
  const [rating, setRating] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch metrics & lists
  useEffect(() => {
    const fetchHistory = async () => {
      if (!token) return;
      setLoading(true);
      try {
        let url = `${API_URL}/api/predictions/history?limit=100`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        if (sentiment) url += `&sentiment=${sentiment}`;
        if (rating) url += `&rating=${rating}`;

        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setHistory(data);
        }
      } catch (err) {
        console.error('Failed to load user history:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [token, search, sentiment, rating]);

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    if (!token) return;
    try {
      let url = `${API_URL}/api/predictions/export?format=${format}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (sentiment) url += `&sentiment=${sentiment}`;
      if (rating) url += `&rating=${rating}`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `my_sentiment_report_${new Date().toISOString().slice(0, 10)}.${format === 'excel' ? 'xlsx' : format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to export:', err);
    }
  };

  // Aggregated KPIs from local list
  const total = history.length;
  const positiveCount = history.filter(h => h.sentiment === 'Positive').length;
  const negativeCount = history.filter(h => h.sentiment === 'Negative').length;
  const avgRating = total > 0 ? (history.reduce((acc, h) => acc + h.rating_prediction, 0) / total).toFixed(1) : '0.0';

  return (
    <Layout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* KPI metrics */}
        <div className="grid-kpis">
          <div className="card">
            <span className="card-title">My Predictions</span>
            <span className="card-value">{total}</span>
          </div>
          <div className="card">
            <span className="card-title" style={{ color: 'var(--color-success)' }}>Positive Sentiments</span>
            <span className="card-value">{positiveCount}</span>
          </div>
          <div className="card">
            <span className="card-title" style={{ color: 'var(--color-danger)' }}>Negative Sentiments</span>
            <span className="card-value">{negativeCount}</span>
          </div>
          <div className="card">
            <span className="card-title" style={{ color: 'var(--color-warning)' }}>Avg Rating</span>
            <span className="card-value">{avgRating} ★</span>
          </div>
        </div>

        {/* Filter controls */}
        <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', flex: 1 }}>
            
            {/* Search Input */}
            <div style={{ position: 'relative', width: '260px' }}>
              <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '14px' }} />
              <input
                type="text"
                className="form-input"
                style={{ width: '100%', paddingLeft: '2.5rem' }}
                placeholder="Search reviews..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Sentiment dropdown */}
            <select
              className="form-input"
              value={sentiment}
              onChange={(e) => setSentiment(e.target.value)}
              style={{ width: '160px' }}
            >
              <option value="">All Sentiments</option>
              <option value="Positive">Positive</option>
              <option value="Negative">Negative</option>
              <option value="Neutral">Neutral</option>
            </select>

            {/* Rating dropdown */}
            <select
              className="form-input"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              style={{ width: '140px' }}
            >
              <option value="">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>

          {/* Export action */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => handleExport('pdf')} className="btn btn-secondary" style={{ gap: '0.25rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              <Download size={14} /> PDF
            </button>
            <button onClick={() => handleExport('excel')} className="btn btn-secondary" style={{ gap: '0.25rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              <Download size={14} /> Excel
            </button>
          </div>
        </div>

        {/* History List */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <History size={16} color="var(--color-primary)" />
            Inference Run Logs
          </h3>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Date</th>
                  <th>Review text</th>
                  <th>Sentiment</th>
                  <th>Rating</th>
                  <th>Confidence</th>
                  <th>Emotion</th>
                  <th>Spam</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                      Loading prediction runs...
                    </td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                      No predictions found. Go to "Analyze Review" to run classifications!
                    </td>
                  </tr>
                ) : (
                  history.map((row) => (
                    <tr key={row.id}>
                      <td>{row.id}</td>
                      <td>{new Date(row.created_at).toLocaleDateString()}</td>
                      <td style={{ maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {row.review_text}
                      </td>
                      <td>
                        <span className={`badge badge-${row.sentiment.toLowerCase()}`}>
                          {row.sentiment}
                        </span>
                      </td>
                      <td>{row.rating_prediction} ★</td>
                      <td>{(row.confidence * 100).toFixed(1)}%</td>
                      <td>{row.emotion || 'N/A'}</td>
                      <td>{row.spam_flag ? '⚠️ Yes' : '✅ No'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </Layout>
  );
};
