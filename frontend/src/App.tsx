import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { UserDashboard } from './pages/UserDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { Predict } from './pages/Predict';
import { BatchPredict } from './pages/BatchPredict';
import { ChatAssistant } from './pages/ChatAssistant';

// Route protection component
const ProtectedRoute: React.FC<{ children: React.ReactNode; requiredRole?: 'Admin' | 'User' }> = ({ children, requiredRole }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: 'var(--bg-main)', color: 'var(--text-secondary)' }}>
        Restoring session credentials...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    // If Admin attempts User dashboard, or User attempts Admin dashboard
    return <Navigate to={user.role === 'Admin' ? '/admin' : '/dashboard'} replace />;
  }

  return <>{children}</>;
};

export const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: 'var(--bg-main)', color: 'var(--text-secondary)' }}>
        Restoring session credentials...
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      <Route 
        path="/dashboard" 
        element={
          <ProtectedRoute requiredRole="User">
            <UserDashboard />
          </ProtectedRoute>
        } 
      />
      
      <Route 
        path="/admin" 
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminDashboard />
          </ProtectedRoute>
        } 
      />
      
      <Route 
        path="/predict" 
        element={
          <ProtectedRoute>
            <Predict />
          </ProtectedRoute>
        } 
      />
      
      <Route 
        path="/batch" 
        element={
          <ProtectedRoute>
            <BatchPredict />
          </ProtectedRoute>
        } 
      />
      
      <Route 
        path="/assistant" 
        element={
          <ProtectedRoute>
            <ChatAssistant />
          </ProtectedRoute>
        } 
      />

      {/* Fallback routing */}
      <Route 
        path="*" 
        element={
          user ? (
            <Navigate to={user.role === 'Admin' ? '/admin' : '/dashboard'} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        } 
      />
    </Routes>
  );
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}
