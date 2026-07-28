import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart2, 
  Play, 
  FileSpreadsheet, 
  MessageSquare, 
  Users, 
  LogOut, 
  Sparkles,
  History
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="logo-container">
          <div className="logo-icon">M</div>
          <span className="logo-text">SentimentAI</span>
        </div>

        <nav className="nav-list">
          {user?.role === 'Admin' ? (
            <Link to="/admin" className={`nav-item ${isActive('/admin') ? 'active' : ''}`}>
              <BarChart2 size={18} />
              <span className="nav-text">Admin Dashboard</span>
            </Link>
          ) : (
            <Link to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
              <History size={18} />
              <span className="nav-text">My History</span>
            </Link>
          )}

          <Link to="/predict" className={`nav-item ${isActive('/predict') ? 'active' : ''}`}>
            <Play size={18} />
            <span className="nav-text">Analyze Review</span>
          </Link>

          <Link to="/batch" className={`nav-item ${isActive('/batch') ? 'active' : ''}`}>
            <FileSpreadsheet size={18} />
            <span className="nav-text">Batch Predict</span>
          </Link>

          <Link to="/assistant" className={`nav-item ${isActive('/assistant') ? 'active' : ''}`}>
            <MessageSquare size={18} />
            <span className="nav-text">AI Assistant</span>
          </Link>
        </nav>

        <div className="nav-item logout" onClick={logout}>
          <LogOut size={18} />
          <span className="nav-text">Logout</span>
        </div>
      </div>

      <div className="main-content">
        <div className="navbar">
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>
              {location.pathname === '/admin' && 'Enterprise Admin Control Panel'}
              {location.pathname === '/dashboard' && 'My Sentiment History'}
              {location.pathname === '/predict' && 'Single Sentiment Classifier'}
              {location.pathname === '/batch' && 'Batch Dataset Inference'}
              {location.pathname === '/assistant' && 'Decision Support AI Assistant'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Welcome back, <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{user?.username}</span> ({user?.role})
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Sparkles size={16} color="var(--color-primary)" />
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Model v1.0.0 Online</span>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
};
