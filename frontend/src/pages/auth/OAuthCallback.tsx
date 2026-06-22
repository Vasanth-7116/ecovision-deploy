import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { api } from '../../api/client';
import { toast } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export const OAuthCallback = () => {
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  useEffect(() => {
    const exchangeToken = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const code = params.get('code');
        
        if (!code) {
          throw new Error('No authentication code provided');
        }

        const response = await api.post('/auth/oauth2/exchange', { code });
        
        if (response.data?.success && response.data?.data) {
          const { user, accessToken } = response.data.data;
          login(user, accessToken);
          
          toast.success(`Welcome, ${user.fullName}`);
          
          if (!user.hasOnboarded) {
            navigate('/onboarding', { replace: true });
          } else {
            navigate('/dashboard', { replace: true });
          }
        } else {
          throw new Error('Failed to exchange authentication code');
        }
      } catch (err: any) {
        console.error('OAuth Callback Error:', err);
        setError(err.message || 'Authentication failed');
        toast.error('Sign-in was cancelled or failed. Please try again.');
        setTimeout(() => navigate('/login', { replace: true }), 2000);
      }
    };

    exchangeToken();
  }, [location.search, login, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-base mesh-bg relative overflow-hidden">
      <div className="noise-overlay"></div>
      
      <div className="relative z-10 flex flex-col items-center">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }} 
          transition={{ duration: 2, repeat: Infinity }}
          className="mb-8"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="url(#emerald-gradient-callback)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-16 h-16">
            <defs>
              <linearGradient id="emerald-gradient-callback" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-emerald)" />
                <stop offset="100%" stopColor="var(--accent-emerald-dim)" />
              </linearGradient>
            </defs>
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
            <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
          </svg>
        </motion.div>
        
        {error ? (
          <div className="text-center">
            <h2 className="text-xl font-display font-semibold text-danger mb-2">Authentication Failed</h2>
            <p className="text-muted text-sm">{error}</p>
          </div>
        ) : (
          <div className="text-center flex flex-col items-center">
            <Loader2 className="w-8 h-8 text-accent animate-spin mb-4" />
            <h2 className="text-xl font-display font-semibold text-white mb-2">Authenticating...</h2>
            <p className="text-muted text-sm">Please wait while we securely sign you in.</p>
          </div>
        )}
      </div>
    </div>
  );
};
