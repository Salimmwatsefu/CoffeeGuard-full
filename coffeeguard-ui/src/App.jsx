import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import WelcomePage from './pages/WelcomePage';
import AuthPage from './pages/AuthPage';
import DashboardHome from './pages/Dashboard';
import Alerts from './pages/Alerts';
import AdminPanel from './pages/AdminPanel';
import MyRadarPage from './pages/MyRadarPage';

import DashboardBackground from './components/DashboardBackground';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center relative z-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-medium text-sm">Verifying session...</p>
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  return children;
};

// 🔒 Added AdminRoute for strict command center access
const AdminRoute = ({ children }) => {
  const { isAuthenticated, user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center relative z-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-medium text-sm">Verifying session...</p>
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (!user?.isAdmin) {
    console.warn("Unauthorized access attempt to Admin Panel.");
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

const AppLayout = () => {
  const location = useLocation();
  const isWelcomePage = location.pathname === '/';

  return (
    <>
      {!isWelcomePage && <DashboardBackground />}
      
      {/* Everything here sits on top of the background */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            
            <Route path="/dashboard" element={<ProtectedRoute><DashboardHome /></ProtectedRoute>} />

            <Route path="/radar" element={
              <ProtectedRoute>
                <MyRadarPage />
              </ProtectedRoute>
            } />
            <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
            
            {/* 🔒 Applied AdminRoute here */}
            <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
          </Routes>
        </main>
      </div>
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppLayout />
      </Router>
    </AuthProvider>
  );
}