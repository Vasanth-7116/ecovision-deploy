import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import './RequestAccess.css';

export const RequestAccess = () => {
  const [institution, setInstitution] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const isEmailValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const validEmail = isEmailValid(email);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!institution || !validEmail) return;
    
    setIsSubmitting(true);
    // Simulate API request
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
    }, 1500);
  };

  return (
    <div className="request-page-wrapper">
      
      {/* BRAND PANEL (LEFT) */}
      <div className="brand-panel">
        <div className="campus-illustration"></div>

        {/* Dashboard Mockup Layer */}
        <div className="dashboard-mockup">
          <div className="mockup-header"></div>
          <div className="mockup-grid">
            <div className="mockup-card">
              <span className="mockup-label">Campus ESG Score</span>
              <span className="mockup-esg-score">A+</span>
              <div className="mockup-trend">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12"><path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/></svg>
                Top 5%
              </div>
              <div className="mockup-chart" style={{ borderBottomColor: 'var(--cyan)' }}></div>
            </div>
            <div className="mockup-card">
              <span className="mockup-label">Net Carbon Footprint</span>
              <span className="mockup-esg-score">-12%</span>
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
            <span>EcoVision AI</span>
          </div>

          <p className="hero-subtitle">
            Join leading institutions using AI-powered sustainability analytics to reduce waste, optimize resources, and achieve ESG goals.
          </p>

          <div className="stats-list">
            <div className="stat-row">
              <span className="stat-emoji">🏫</span>
              <div className="stat-text">
                <div className="stat-val">Partnered with 50+ Campuses</div>
                <div className="stat-lbl">Trusted globally</div>
              </div>
            </div>
            <div className="stat-row">
              <span className="stat-emoji">🌱</span>
              <div className="stat-text">
                <div className="stat-val">120,000+ Reports Generated</div>
                <div className="stat-lbl">Automated ESG compliance</div>
              </div>
            </div>
            <div className="stat-row">
              <span className="stat-emoji">♻️</span>
              <div className="stat-text">
                <div className="stat-val">35% Average Waste Reduction</div>
                <div className="stat-lbl">Achieved in first 12 months</div>
              </div>
            </div>
          </div>

          <div className="trust-badges">
            <div className="trust-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>
              Powered by IBM Watsonx
            </div>
            <div className="trust-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Enterprise Security
            </div>
            <div className="trust-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>
              ISO Compliant
            </div>
          </div>
        </div>
      </div>

      {/* FORM PANEL (RIGHT) */}
      <div className="form-panel">
        <div className="blob blob-a"></div>
        <div className="blob blob-b"></div>

        <div className="border-wrap">
          <div className="card">
            
            <div className="stepper">
              <div className="step active">
                <div className="step-circle">1</div>
                <div className="step-label">Details</div>
              </div>
              <div className="step">
                <div className="step-circle">2</div>
                <div className="step-label">Verification</div>
              </div>
              <div className="step">
                <div className="step-circle">3</div>
                <div className="step-label">Approval</div>
              </div>
            </div>

            <h2 className="welcome-title">Request access</h2>
            <p className="lead">Tell us about your institution to get started</p>

            {isSuccess ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#5ef2a3" strokeWidth="2" style={{ width: '48px', height: '48px', margin: '0 auto 16px' }}>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <h3 style={{ color: '#f3f6f4', fontSize: '18px', marginBottom: '8px' }}>Request Submitted</h3>
                <p style={{ color: '#93a89c', fontSize: '14px', lineHeight: '1.5' }}>Our team is reviewing your details. We will contact you at {email} within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <label className="input-label">Institution name</label>
                <div className="field">
                  <div className="field-inner">
                    <svg className="icon-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="4" y="4" width="16" height="16" rx="2" ry="2"/>
                      <path d="M9 9h6M9 13h6M9 17h6M4 17h16"/>
                    </svg>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Stanford University" 
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                    />
                  </div>
                </div>

                <label className="input-label">Work email address</label>
                <div className="field">
                  <div className="field-inner">
                    <svg className="icon-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M3 7l9 6 9-6" />
                    </svg>
                    <input 
                      type="email" 
                      required
                      placeholder="you@institution.edu" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    {email.length > 0 && (
                      validEmail ? (
                        <div className="status-badge success">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M20 6L9 17l-5-5"/></svg>
                          Looks good
                        </div>
                      ) : (
                        <div className="status-badge" style={{ color: '#ff6b5b' }}>
                          Invalid email
                        </div>
                      )
                    )}
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={isSubmitting || !institution || !validEmail}>
                  {isSubmitting ? (
                    'Submitting...'
                  ) : (
                    <>
                      Continue to verification
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="login-link">
              Already partnered? <Link to="/login">Sign in here</Link>
            </div>

          </div>
        </div>
      </div>

    </div>
  );
};
