import { useState, FormEvent } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api/client';
import { toast } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import './Login.css';

const DEMO_EMAIL = 'admin@ecovision.ai';
const DEMO_PASSWORD = 'Admin@123456';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();
  const location = useLocation();

  const doLogin = async (loginEmail: string, loginPassword: string, isDemo = false) => {
    const setter = isDemo ? setIsDemoLoading : setIsLoading;
    setter(true);
    try {
      const response = await api.post('/auth/login', { email: loginEmail, password: loginPassword });
      if (response.data?.success && response.data?.data) {
        const { user, accessToken } = response.data.data;
        login(user, accessToken);
        toast.success(`Welcome back, ${user.fullName}! 🌱`);
        const params = new URLSearchParams(location.search);
        const next = params.get('next') || '/dashboard';
        navigate(next);
      } else {
        toast.error(response.data?.message || 'Login failed. Please check your credentials.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Login failed. Please verify your credentials or ensure the server is running.');
    } finally {
      setter(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    await doLogin(email, password);
  };

  const handleDemoClick = async () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await doLogin(DEMO_EMAIL, DEMO_PASSWORD, true);
  };

  return (
    <div className="login-page-wrapper">
      
      {/* BRAND PANEL (LEFT) */}
      <div className="brand-panel">
        <div className="grid-overlay"></div>
        
        {/* Floating Eco Particles */}
        <div className="particles">
          {/* Leaf */}
          <svg className="particle p1" viewBox="0 0 24 24" fill="currentColor"><path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66l.95-2.3c.48.17.98.3 1.34.3C12 20 19 14 19 8c0-1.5-.2-2.9-.6-4.2C16.9 4.2 15.5 4 14 4c-5 0-9 4-9 9 0 1 .2 2 .5 2.9l-1.9.7c-.4-1.1-.6-2.3-.6-3.6 0-6 5-11 11-11 2 0 3.8.3 5.4.9C19.7 5 20 6.4 20 8c0 1.2-.2 2.3-.5 3.3L17 8z"/></svg>
          {/* Solar Panel */}
          <svg className="particle p2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 17h18M3 13h18M3 9h18M8 21V3M16 21V3M2 21h20M4 3h16"/></svg>
          {/* Water Drop */}
          <svg className="particle p3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
          {/* Recycling */}
          <svg className="particle p4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 8l-4-4-4 4M17 4v7a4 4 0 0 1-4 4H3M3 16l4 4 4-4M7 20v-7a4 4 0 0 1 4-4h10"/></svg>
        </div>

        {/* Dashboard Mockup Layer */}
        <div className="dashboard-mockup">
          <div className="mockup-header"></div>
          <div className="mockup-grid">
            <div className="mockup-card">
              <div className="mockup-chart" style={{ borderBottomColor: 'var(--cyan)' }}></div>
            </div>
            <div className="mockup-card">
              <div className="mockup-chart"></div>
            </div>
          </div>
        </div>

        <div className="brand-content">
          <div className="logo-3d">
            <div className="logo-icon-3d">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 4c8 0 11 5 11 11 0 0-8 1-11-3-2-2.5-2-6-2-6s2 0 2 0z"/>
              </svg>
            </div>
            <span>EcoVision <span className="accent">AI</span></span>
          </div>

          <p style={{ color: '#93a89c', fontSize: '18px', lineHeight: '1.6', marginBottom: '20px' }}>
            Intelligence for a sustainable tomorrow. Monitor, manage, and optimize your campus carbon footprint with real-time analytics.
          </p>

          <div className="brand-stats">
            <div className="stat-item">
              <div className="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
              <div className="stat-content">
                <div className="stat-val-row">
                  <h3>12.4 Tons</h3>
                  <svg className="sparkline" viewBox="0 0 60 20"><path d="M0 15 Q 10 5, 20 10 T 40 8 T 60 2" stroke="var(--emerald)"/></svg>
                </div>
                <p>CO₂ saved this month</p>
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21V9M10 21V3M17 21v-7"/></svg></div>
              <div className="stat-content">
                <div className="stat-val-row">
                  <h3>98% Segregation</h3>
                  <svg className="sparkline" viewBox="0 0 60 20"><path d="M0 18 Q 15 18, 30 10 T 60 2" stroke="var(--cyan)"/></svg>
                </div>
                <p>Campus waste efficiency</p>
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="3" width="16" height="6" rx="1.5"/><rect x="4" y="11" width="16" height="6" rx="1.5"/></svg></div>
              <div className="stat-content">
                <div className="stat-val-row">
                  <h3>5,200 Reports</h3>
                  <svg className="sparkline" viewBox="0 0 60 20"><path d="M0 12 Q 20 12, 30 5 T 60 2" stroke="var(--emerald)"/></svg>
                </div>
                <p>Generated automatically</p>
              </div>
            </div>
          </div>
        </div>

        <div className="powered-badge">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>
          Powered by AI + IBM Watsonx
        </div>
      </div>

      {/* FORM PANEL (RIGHT) */}
      <div className="form-panel">
        <div className="blob blob-a"></div>
        <div className="blob blob-b"></div>
        <div className="noise"></div>

        <div className="border-wrap">
          <div className="card">

            <h2 className="welcome-title">Welcome back</h2>
            <p className="lead">Sign in to access your sustainability analytics</p>

            <div className="demo-box">
              <div className="label" style={{ color: 'var(--emerald)' }}>SANDBOX DEMO</div>
              <div className="desc">Explore the platform instantly with a pre-configured account — no credentials needed.</div>
              <button type="button" className="btn-ghost" onClick={handleDemoClick} disabled={isDemoLoading || isLoading}>
                {isDemoLoading ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <Loader2 size={16} className="animate-spin" /> Authenticating...
                  </span>
                ) : (
                  '✦ Quick demo sandbox login'
                )}
              </button>
            </div>

            <div className="divider">or sign in with email</div>

            <form onSubmit={handleSubmit}>
              <label className="input-label">Email address</label>
              <div className="field">
                <div className="field-inner">
                  <svg className="icon-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 7l9 6 9-6" />
                  </svg>
                  <input 
                    type="email" 
                    required
                    placeholder="you@ecovision.ai" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <label className="input-label">Password</label>
              <div className="field">
                <div className="field-inner">
                  <svg className="icon-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="4" y="10" width="16" height="10" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    required
                    placeholder="••••••••" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" className="eye-toggle" onClick={() => setShowPassword(!showPassword)} aria-label="show password">
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="row-group">
                <div className="remember">
                  <div className={`checkbox ${rememberMe ? 'checked' : ''}`} onClick={() => setRememberMe(!rememberMe)}></div>
                  Remember me for 30 days
                </div>
                <a href="#" className="forgot" onClick={(e) => e.preventDefault()}>Forgot password?</a>
              </div>

              <button type="submit" className="btn-primary" disabled={isLoading || isDemoLoading}>
                {isLoading ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <Loader2 size={16} className="animate-spin" /> Authenticating...
                  </span>
                ) : (
                  <>
                    Access platform
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </>
                )}
              </button>
            </form>

            <button type="button" className="oauth" onClick={() => window.location.href = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/oauth2/authorization/google`}>
              <svg viewBox="0 0 48 48" width="16" height="16">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6 29.6 4 24 4c-7.7 0-14.3 4.4-17.7 10.7z" />
                <path fill="#4CAF50" d="M24 44c5.5 0 10.5-2.1 14.3-5.5l-6.6-5.6C29.6 34.7 27 35.5 24 35.5c-5.3 0-9.6-3.4-11.2-8.1l-6.5 5C9.6 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.9l6.6 5.6C40.9 36.5 44 30.9 44 24c0-1.3-.1-2.7-.4-3.5z" />
              </svg>
              Google OAuth 2.0
            </button>

            <div className="footer-trust">
              <span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <rect x="4" y="10" width="16" height="10" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
                256-bit SSL
              </span>
              <span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3c2.5 2.5 4 6 4 9s-1.5 6.5-4 9c-2.5-2.5-4-6-4-9s1.5-6.5 4-9z" />
                </svg>
                carbon neutral
              </span>
              <span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
                </svg>
                SOC 2
              </span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
