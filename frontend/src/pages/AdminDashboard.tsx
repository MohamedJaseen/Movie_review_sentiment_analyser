import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { 
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Users, 
  Play, 
  TrendingUp, 
  MessageCircle, 
  Settings, 
  Activity,
  UserCheck,
  AlertTriangle,
  Download
} from 'lucide-react';

interface Kpis {
  total_users: number;
  total_predictions: number;
  positive_reviews: number;
  negative_reviews: number;
  neutral_reviews: number;
  average_confidence: number;
  active_users: number;
  feedback_count: number;
}

interface ChartPoint {
  label: string;
  value: number;
}

interface UserRow {
  id: number;
  username: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface FeedbackRow {
  id: number;
  prediction_id: number;
  original_sentiment: string;
  predicted_sentiment: string;
  corrected_sentiment: string;
  comments: string;
  created_at: string;
}

export const AdminDashboard: React.FC = () => {
  const { token } = useAuth();
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [sentimentData, setSentimentData] = useState<ChartPoint[]>([]);
  const [dailyTrend, setDailyTrend] = useState<ChartPoint[]>([]);
  const [userGrowth, setUserGrowth] = useState<ChartPoint[]>([]);
  const [recentPredictions, setRecentPredictions] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<UserRow[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackRow[]>([]);
  const [modelAccuracy, setModelAccuracy] = useState<number>(0.925);
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'feedback'>('analytics');
  const [loading, setLoading] = useState<boolean>(true);

  const API_URL = 'http://127.0.0.1:8000';

  const fetchData = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/dashboard/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setKpis(data.kpis);
        setSentimentData(data.sentiment_distribution);
        setDailyTrend(data.daily_prediction_trend);
        setUserGrowth(data.user_growth);
        setRecentPredictions(data.recent_predictions);
        setActivities(data.recent_activities);
        setModelAccuracy(data.model_accuracy);
      }

      // Fetch users list
      const uRes = await fetch(`${API_URL}/api/users/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (uRes.ok) {
        setUsersList(await uRes.json());
      }

      // Fetch feedback list
      const fRes = await fetch(`${API_URL}/api/feedback/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (fRes.ok) {
        setFeedbackList(await fRes.json());
      }

    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto refresh every 10 seconds for Real-Time metrics
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [token]);

  const toggleUserStatus = async (user: UserRow) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/users/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: !user.is_active }),
      });
      if (res.ok) {
        fetchData();
      } else {
        alert("Action failed: Cannot deactivate yourself.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleUserRole = async (user: UserRow) => {
    if (!token) return;
    const newRole = user.role === 'Admin' ? 'User' : 'Admin';
    try {
      const res = await fetch(`${API_URL}/api/users/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        fetchData();
      } else {
        alert("Action failed: Cannot change role of yourself.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownloadFeedbackDataset = async () => {
    if (!token) return;
    // Call predictions export endpoint
    try {
      const res = await fetch(`${API_URL}/api/predictions/export?format=csv`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `incorrect_feedback_dataset_${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const PIE_COLORS = ['#10b981', '#ef4444', '#64748b'];

  if (loading && !kpis) {
    return (
      <Layout>
        <div style={{ textAlign: 'center', padding: '5rem', color: 'var(--text-secondary)' }}>
          Loading real-time admin analytics...
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* KPI metrics cards */}
        {kpis && (
          <div className="grid-kpis">
            <div className="card">
              <span className="card-title">Total Users</span>
              <span className="card-value">{kpis.total_users}</span>
              <Users size={18} className="card-icon" color="var(--color-primary)" />
            </div>
            <div className="card">
              <span className="card-title">Inference Requests</span>
              <span className="card-value">{kpis.total_predictions}</span>
              <Play size={18} className="card-icon" color="var(--color-success)" />
            </div>
            <div className="card">
              <span className="card-title">Average Confidence</span>
              <span className="card-value">{(kpis.average_confidence * 100).toFixed(1)}%</span>
              <TrendingUp size={18} className="card-icon" color="var(--color-primary)" />
            </div>
            <div className="card">
              <span className="card-title">Estimated Accuracy</span>
              <span className="card-value">{(modelAccuracy * 100).toFixed(1)}%</span>
              <Activity size={18} className="card-icon" color="var(--color-success)" />
            </div>
          </div>
        )}

        {/* Tab Selector */}
        <div className="card" style={{ display: 'flex', gap: '1rem', padding: '0.75rem 1.25rem' }}>
          <button 
            onClick={() => setActiveTab('analytics')} 
            className={`btn ${activeTab === 'analytics' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
          >
            System Analytics
          </button>
          <button 
            onClick={() => setActiveTab('users')} 
            className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
          >
            User Accounts ({usersList.length})
          </button>
          <button 
            onClick={() => setActiveTab('feedback')} 
            className={`btn ${activeTab === 'feedback' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
          >
            Feedback Loop ({feedbackList.length})
          </button>
        </div>

        {/* ================= TAB 1: ANALYTICS ================= */}
        {activeTab === 'analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Visual Charts */}
            <div className="grid-charts">
              {/* Daily Inference Trends */}
              <div className="card" style={{ minHeight: '320px' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Inference Requests Trend</h4>
                <div style={{ width: '100%', height: '240px' }}>
                  <ResponsiveContainer>
                    <AreaChart data={dailyTrend}>
                      <defs>
                        <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={10} />
                      <YAxis stroke="var(--text-muted)" fontSize={10} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f1524', border: '1px solid var(--border-color)', color: 'white' }} />
                      <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorTrend)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Sentiment Distribution Pie Chart */}
              <div className="card" style={{ minHeight: '320px', display: 'flex', flexDirection: 'column' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Sentiment Distribution</h4>
                <div style={{ display: 'flex', alignItems: 'center', flex: 1, gap: '1rem' }}>
                  <div style={{ width: '60%', height: '200px' }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={sentimentData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={85}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {sentimentData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0f1524', border: '1px solid var(--border-color)', color: 'white' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Legends */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
                    {sentimentData.map((s, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '4px', backgroundColor: PIE_COLORS[i] }}></div>
                        <span style={{ color: 'var(--text-secondary)' }}>{s.label}: <b>{s.value}</b></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Logs & Recent runs grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              
              {/* Recent System Activity Logs */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Activity size={16} color="var(--color-primary)" />
                  Audit Trail
                </h3>
                <div className="table-container">
                  <table className="custom-table" style={{ fontSize: '0.8rem' }}>
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>User</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activities.map((act, i) => (
                        <tr key={i}>
                          <td>{act.time}</td>
                          <td><b>{act.username}</b></td>
                          <td style={{ color: 'var(--color-primary)' }}>{act.action}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recent predictions snippet */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Play size={16} color="var(--color-success)" />
                  Recent Predictions
                </h3>
                <div className="table-container">
                  <table className="custom-table" style={{ fontSize: '0.8rem' }}>
                    <thead>
                      <tr>
                        <th>Review Snippet</th>
                        <th>Sentiment</th>
                        <th>Confidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentPredictions.map((p, i) => (
                        <tr key={i}>
                          <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.review_text}
                          </td>
                          <td>
                            <span className={`badge badge-${p.sentiment.toLowerCase()}`}>{p.sentiment}</span>
                          </td>
                          <td>{(p.confidence * 100).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ================= TAB 2: USER MANAGEMENT ================= */}
        {activeTab === 'users' && (
          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserCheck size={16} color="var(--color-primary)" />
              User Registration Panel
            </h3>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Email Address</th>
                    <th>User Role</th>
                    <th>Account Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((user) => (
                    <tr key={user.id}>
                      <td>{user.id}</td>
                      <td><b>{user.username}</b></td>
                      <td>{user.email}</td>
                      <td>
                        <span style={{ fontWeight: 600, color: user.role === 'Admin' ? 'var(--color-primary)' : 'var(--text-secondary)' }}>
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${user.is_active ? 'positive' : 'negative'}`}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <button onClick={() => toggleUserRole(user)} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                            Toggle Role
                          </button>
                          <button 
                            onClick={() => toggleUserStatus(user)} 
                            className={`btn ${user.is_active ? 'btn-danger' : 'btn-primary'}`} 
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                          >
                            {user.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB 3: FEEDBACK LOOP ================= */}
        {activeTab === 'feedback' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Feedback Summary / Download card */}
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontWeight: 600, fontSize: '0.95rem' }}>Model Correction Logs</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  User feedback submitted to retrain future model versions. Download the feedback loop dataset below.
                </p>
              </div>
              <button onClick={handleDownloadFeedbackDataset} className="btn btn-primary" style={{ gap: '0.25rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                <Download size={14} /> Download Feedback CSV
              </button>
            </div>

            {/* Feedback entries listing */}
            <div className="card">
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Pred ID</th>
                      <th>Original Sentiment</th>
                      <th>Correct Sentiment</th>
                      <th>Comments</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedbackList.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                          No feedback submissions found yet.
                        </td>
                      </tr>
                    ) : (
                      feedbackList.map((fb) => (
                        <tr key={fb.id}>
                          <td>{fb.id}</td>
                          <td>{fb.prediction_id}</td>
                          <td>
                            <span className="badge badge-neutral">{fb.original_sentiment}</span>
                          </td>
                          <td>
                            <span className={`badge badge-${fb.corrected_sentiment.toLowerCase()}`}>
                              {fb.corrected_sentiment}
                            </span>
                          </td>
                          <td style={{ fontStyle: 'italic' }}>
                            {fb.comments ? `"${fb.comments}"` : 'None'}
                          </td>
                          <td>{new Date(fb.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </div>
    </Layout>
  );
};
