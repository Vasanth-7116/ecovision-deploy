import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './LandingPage.css';

export const LandingPage = () => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const fadeEls = document.querySelectorAll('.landing-wrapper .fade-in');
    const fadeObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.15 });
    fadeEls.forEach(el => fadeObserver.observe(el));

    const statEls = document.querySelectorAll('.landing-wrapper .stat-num');
    const statObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        const target = parseInt(el.dataset.target || '0', 10);
        const suffix = el.dataset.suffix || '';
        const duration = 1400;
        const start = performance.now();
        function tick(now: number) {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const value = Math.round(target * eased);
          el.textContent = value.toLocaleString() + suffix;
          if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        statObserver.unobserve(el);
      });
    }, { threshold: 0.4 });
    statEls.forEach(el => statObserver.observe(el));

    return () => {
      fadeObserver.disconnect();
      statObserver.disconnect();
    };
  }, []);

  return (
    <div className="landing-wrapper">
      <div className="bg-fixed">
        <div className="blob blob-a"></div>
        <div className="blob blob-b"></div>
        <div className="blob blob-c"></div>
      </div>
      <div className="noise"></div>

      <nav id="nav" className={isScrolled ? 'scrolled' : ''}>
        <div className="brand">
          <div className="brand-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="#5ef2a3" strokeWidth="1.6">
              <path d="M7 4c8 0 11 5 11 11 0 0-8 1-11-3-2-2.5-2-6-2-6s2 0 2 0z" strokeLinejoin="round" strokeLinecap="round"/>
            </svg>
          </div>
          EcoVision <span className="accent">AI</span>
        </div>
        <div className="nav-links">
          <a href="#capabilities">Features</a>
          <a href="#how">How it works</a>
          <a href="#sdgs">SDGs</a>
        </div>
        <div className="nav-right">
          <Link to="/login" className="signin">Sign in</Link>
          <Link to="/request-access" className="btn-nav">Get started</Link>
        </div>
      </nav>

      <header className="hero">
        <span className="pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/>
          </svg>
          the future of campus sustainability
        </span>
        <h1 className="hero-title">Intelligence for a<br/><span className="grad">sustainable tomorrow</span></h1>
        <p className="hero-sub">Empower your institution with real-time AI analytics to optimize energy, reduce waste, and achieve carbon neutrality faster than ever before.</p>

        <div className="hero-ctas">
          <Link to="/request-access" className="btn-primary">
            Get started 
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </Link>
          <a href="#" className="btn-ghost-play">
            <span className="playcircle">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </span>
            Watch demo
          </a>
        </div>

        <div className="shimmer-wrap fade-in" style={{ maxWidth: '880px', margin: '0 auto' }}>
          <div className="glass stats-bar">
            <span className="stats-tag"><span className="dot"></span>mock aggregate data</span>
            <div className="stats-grid">
              <div><div className="stat-num" data-target="2400000" data-suffix="+">0</div><div className="stat-label">kWh saved</div></div>
              <div><div className="stat-num" data-target="42" data-suffix="+">0</div><div className="stat-label">institutions</div></div>
              <div><div className="stat-num" data-target="18000" data-suffix="">0</div><div className="stat-label">tons CO₂ tracked</div></div>
              <div><div className="stat-num" data-target="94" data-suffix="%">0</div><div className="stat-label">avg. score</div></div>
            </div>
          </div>
        </div>
      </header>

      <section className="big-stat fade-in">
        <h2>94% average<br/>sustainability score</h2>
        <div className="tag">ACHIEVED WITHIN 12 MONTHS BY OUR TOP PARTNERS</div>
      </section>

      <section className="capabilities" id="capabilities">
        <div className="section-head fade-in">
          <h2>Powerful capabilities</h2>
          <p>Everything you need to manage your campus environmental impact, powered by WatsonX AI.</p>
        </div>

        <div className="capability-grid">
          <div className="cap-card ai-card fade-in">
            <div className="icon-box purple">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>
            </div>
            <h3>WatsonX AI assistant</h3>
            <p>Get proactive recommendations, automated anomaly detection, and natural language query responses powered by IBM Granite models.</p>

            <div className="chat-block">
              <div className="chat-q">
                <span className="dot-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg></span>
                "How can we reduce heating costs in the science block?"
              </div>
              <div className="chat-a"><b>AI:</b> Based on last month's sensor data, adjusting the HVAC schedule during non-lab hours can save approximately <span className="hl">12%</span> in energy usage…</div>
            </div>
            <div className="chat-block">
              <div className="chat-q">
                <span className="dot-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg></span>
                "Which campus building has the worst carbon score?"
              </div>
              <div className="chat-a"><b>AI:</b> Engineering Block C scores <span className="hl">2.4× above</span> campus average. Replacing legacy chillers could cut that by 40% within 18 months.</div>
            </div>

            <span className="powered-badge">✦ powered by IBM Granite</span>
          </div>

          <div className="cap-card fade-in">
            <div className="icon-box green">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21V9M10 21V3M17 21v-7"/></svg>
            </div>
            <h3>Real-time analytics</h3>
            <p>Monitor energy, water, and waste metrics across all facilities as they happen.</p>
          </div>

          <div className="cap-card featured fade-in">
            <div className="icon-box green">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h4l3 8 4-16 3 8h4"/></svg>
            </div>
            <h3>Scope 1, 2, 3 tracking</h3>
            <p>Accurately measure your carbon footprint with automated GHG reporting.</p>
          </div>
        </div>

        <div className="doc-row fade-in">
          <div className="icon-box green">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="3" width="16" height="6" rx="1.5"/><rect x="4" y="11" width="16" height="6" rx="1.5"/>
            </svg>
          </div>
          <div>
            <h3>Document intelligence</h3>
            <p>Extract compliance insights instantly from legacy PDF reports.</p>
          </div>
        </div>
      </section>

      <section className="how" id="how">
        <h2 className="fade-in">How it works</h2>
        <div className="stepper fade-in">
          <div className="step-circle">1</div>
          <div className="step-line"></div>
          <div className="step-circle">2</div>
          <div className="step-line"></div>
          <div className="step-circle">3</div>
        </div>
        <div className="step-labels fade-in">
          <div><h4>Connect data</h4><p>Integrate IoT sensors and utility APIs for automated, real-time data flow.</p></div>
          <div><h4>AI analyzes</h4><p>Our machine learning models detect anomalies and identify optimization patterns.</p></div>
          <div><h4>Take action</h4><p>Implement actionable, AI-driven steps to reduce your carbon footprint.</p></div>
        </div>
      </section>

      <section className="sdg" id="sdgs">
        <div className="fade-in">
          <h2>Aligned with global goals</h2>
          <p>EcoVision AI is built from the ground up to support the UN Sustainable Development Goals, helping institutions track and report their progress.</p>
          <a href="#" className="read-mission">
            Read our mission 
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17L17 7M7 7h10v10"/></svg>
          </a>
        </div>
        <div className="sdg-grid fade-in">
          <div className="sdg-card">
            <div className="sdg-num" style={{ background: 'var(--amber)' }}>7</div>
            <div className="sdg-body"><h4>Affordable &amp; clean energy</h4><p>Optimize power usage and transition to renewables.</p></div>
          </div>
          <div className="sdg-card">
            <div className="sdg-num" style={{ background: 'var(--orange)' }}>11</div>
            <div className="sdg-body"><h4>Sustainable cities</h4><p>Build resilient and green campus communities.</p></div>
          </div>
          <div className="sdg-card">
            <div className="sdg-num" style={{ background: 'var(--tan)' }}>12</div>
            <div className="sdg-body"><h4>Responsible consumption</h4><p>Minimize waste and promote recycling initiatives.</p></div>
          </div>
          <div className="sdg-card">
            <div className="sdg-num" style={{ background: 'var(--forest)', color: '#eafff2' }}>13</div>
            <div className="sdg-body"><h4>Climate action</h4><p>Track and aggressively reduce carbon emissions.</p></div>
          </div>
        </div>
      </section>

      <footer>
        <div className="footer-brand">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M7 4c8 0 11 5 11 11 0 0-8 1-11-3-2-2.5-2-6-2-6s2 0 2 0z" strokeLinejoin="round" strokeLinecap="round"/>
          </svg>
          EcoVision AI
        </div>
        <div className="sdg-chips">
          <span className="sdg-chip" style={{ color: 'var(--amber)', borderColor: 'rgba(252,195,11,0.4)' }}>SDG 7</span>
          <span className="sdg-chip" style={{ color: 'var(--orange)', borderColor: 'rgba(253,157,36,0.4)' }}>SDG 11</span>
          <span className="sdg-chip" style={{ color: 'var(--tan)', borderColor: 'rgba(191,139,46,0.4)' }}>SDG 12</span>
          <span className="sdg-chip" style={{ color: 'var(--forest)', borderColor: 'rgba(63,126,68,0.5)' }}>SDG 13</span>
        </div>
        <div className="footer-copy">© 2026 EcoVision AI. All rights reserved.</div>
      </footer>
    </div>
  );
};
