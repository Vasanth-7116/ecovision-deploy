import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/public/LandingPage';
import { Login } from './pages/auth/Login';
import { RequestAccess } from './pages/auth/RequestAccess';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ResetPassword } from './pages/auth/ResetPassword';
import { OAuthCallback } from './pages/auth/OAuthCallback';
import { Dashboard } from './pages/Dashboard';
import { Carbon } from './pages/Carbon';
import { Waste } from './pages/Waste';
import { Chat } from './pages/Chat';
import { Document } from './pages/Document';
import { Settings } from './pages/Settings';
import { Telemetry } from './pages/Telemetry';
import { Heatmap } from './pages/Heatmap';
import { Leaderboard } from './pages/Leaderboard';
import { ResourceLogging } from './pages/ResourceLogging';
import { Trends } from './pages/Trends';
import { Compliance } from './pages/Compliance';
import { SplashScreen } from './components/auth/SplashScreen';
import { OnboardingModal } from './components/auth/OnboardingModal';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './stores/useAuthStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
  },
});

const ProtectedRoute = ({ children }: { children: React.ReactElement }) => {
  const { isAuthenticated, isHydrated } = useAuthStore();
  const location = useLocation();

  if (!isHydrated) return null;
  if (!isAuthenticated) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return children;
};

const AuthRoute = ({ children }: { children: React.ReactElement }) => {
  const { isAuthenticated, isHydrated } = useAuthStore();
  
  if (!isHydrated) return null;
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const { fetchMe, isHydrated } = useAuthStore();

  useEffect(() => {
    if (isHydrated) {
      fetchMe();
    }
  }, [isHydrated, fetchMe]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {showSplash ? (
          <SplashScreen onComplete={() => setShowSplash(false)} />
        ) : (
          <>
            <Routes>
              {/* Public Marketing Route */}
              <Route path="/" element={<LandingPage />} />

              {/* Public Auth Routes */}
              <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
              <Route path="/oauth/callback" element={<OAuthCallback />} />
              <Route path="/request-access" element={<AuthRoute><RequestAccess /></AuthRoute>} />
              <Route path="/forgot-password" element={<AuthRoute><ForgotPassword /></AuthRoute>} />
              <Route path="/reset-password" element={<AuthRoute><ResetPassword /></AuthRoute>} />

              {/* Protected App Routes */}
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/carbon" element={<Carbon />} />
                <Route path="/waste" element={<Waste />} />
                <Route path="/resources" element={<ResourceLogging />} />
                <Route path="/trends" element={<Trends />} />
                <Route path="/compliance" element={<Compliance />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/documents" element={<Document />} />
                <Route path="/telemetry" element={<Telemetry />} />
                <Route path="/heatmap" element={<Heatmap />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
              
              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <OnboardingModal />
          </>
        )}
      </BrowserRouter>
      <Toaster 
        position="top-right"
        toastOptions={{
          style: { background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' },
          success: { iconTheme: { primary: 'var(--accent-emerald)', secondary: 'var(--bg-elevated)' } },
        }} 
      />
    </QueryClientProvider>
  );
}

export default App;
