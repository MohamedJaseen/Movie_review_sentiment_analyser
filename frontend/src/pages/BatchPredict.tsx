import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { API_URL } from '../config';
import { 
  Upload, 
  FileText, 
  Download, 
  CheckCircle, 
  AlertTriangle,
  Play,
  FileSpreadsheet
} from 'lucide-react';

interface PredictionRow {
  id: number;
  review_text: string;
  sentiment: string;
  confidence: number;
  rating_prediction: number;
  emotion: string;
}

interface BatchResult {
  total_records: number;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  failed_count: number;
  predictions: PredictionRow[];
}

export const BatchPredict: React.FC = () => {
  const { token } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setError(null);
      setResult(null);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${API_URL}/api/predictions/batch`, {
        method: 'POST',
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Batch analysis failed');
      }

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Server unreachable or file format invalid.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/predictions/export?format=${format}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `batch_predictions_${new Date().toISOString().slice(0,10)}.${format === 'excel' ? 'xlsx' : format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error exporting dataset:', err);
    }
  };

  return (
    <Layout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* 1. Upload Section */}
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Upload size={18} color="var(--color-primary)" />
            Batch Process Movie Dataset
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            Upload a `.csv`, `.xlsx`, or `.json` file containing a column of movie reviews (headers like "review" or "text").
            The system will analyze and classify up to 2,000 reviews at a time.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              style={{ display: 'none' }}
              accept=".csv,.xlsx,.xls,.json"
            />
            
            <div 
              onClick={handleUploadClick}
              style={{
                width: '100%',
                border: '2px dashed var(--border-color)',
                borderRadius: '12px',
                padding: '3rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                cursor: 'pointer',
                backgroundColor: 'rgba(15, 23, 42, 0.4)',
                transition: 'border-color 0.2s ease',
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  setFile(e.dataTransfer.files[0]);
                  setError(null);
                  setResult(null);
                }
              }}
            >
              <FileSpreadsheet size={48} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
              {file ? (
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{file.name}</span>
                  <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {(file.size / 1024).toFixed(1)} KB
                  </span>
                </div>
              ) : (
                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Drag & drop your dataset here, or <span style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>browse files</span>
                </span>
              )}
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '220px' }}
              disabled={!file || loading}
            >
              {loading ? 'Processing dataset...' : 'Start Batch Inference'}
            </button>
          </form>

          {error && (
            <div style={{ marginTop: '1.25rem', backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: 'var(--color-danger)', borderRadius: '8px', padding: '0.75rem', fontSize: '0.85rem', textAlign: 'center' }}>
              {error}
            </div>
          )}
        </div>

        {/* 2. Results Section */}
        {result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* KPI statistics cards */}
            <div className="grid-kpis">
              <div className="card">
                <span className="card-title">Total Records</span>
                <span className="card-value">{result.total_records}</span>
              </div>
              <div className="card">
                <span className="card-title" style={{ color: 'var(--color-success)' }}>Positive Reviews</span>
                <span className="card-value">{result.positive_count}</span>
              </div>
              <div className="card">
                <span className="card-title" style={{ color: 'var(--color-danger)' }}>Negative Reviews</span>
                <span className="card-value">{result.negative_count}</span>
              </div>
              <div className="card">
                <span className="card-title" style={{ color: 'var(--text-secondary)' }}>Neutral Reviews</span>
                <span className="card-value">{result.neutral_count}</span>
              </div>
              {result.failed_count > 0 && (
                <div className="card" style={{ border: '1px solid var(--color-danger)' }}>
                  <span className="card-title">Failed Rows</span>
                  <span className="card-value" style={{ color: 'var(--color-danger)' }}>{result.failed_count}</span>
                </div>
              )}
            </div>

            {/* Export actions card */}
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontWeight: 600, fontSize: '0.95rem' }}>Batch Analysis Complete</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Download full predictions sheet with XAI and NLP features.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button onClick={() => handleExport('pdf')} className="btn btn-secondary" style={{ gap: '0.25rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                  <Download size={14} /> PDF Report
                </button>
                <button onClick={() => handleExport('excel')} className="btn btn-secondary" style={{ gap: '0.25rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                  <Download size={14} /> Excel Sheet
                </button>
                <button onClick={() => handleExport('csv')} className="btn btn-secondary" style={{ gap: '0.25rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                  <Download size={14} /> CSV Data
                </button>
              </div>
            </div>

            {/* Snippet table preview */}
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Data Table Preview</h3>
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Review Text</th>
                      <th>Sentiment</th>
                      <th>Rating</th>
                      <th>Confidence</th>
                      <th>Emotion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.predictions.slice(0, 10).map((row, i) => (
                      <tr key={i}>
                        <td>{row.id}</td>
                        <td style={{ maxWidth: '350px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {result.predictions.length > 10 && (
                <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                  Showing first 10 rows of {result.predictions.length}. Export database to inspect the full list.
                </p>
              )}
            </div>

          </div>
        )}
      </div>
    </Layout>
  );
};
