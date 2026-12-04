import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

// Animated counter hook
function useCounter(target, duration = 2000, startTrigger = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!startTrigger) return;
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration, startTrigger]);
  return count;
}

function CounterStat({ value, label, suffix = '' }) {
  const ref = useRef(null);
  const [started, setStarted] = useState(false);
  const count = useCounter(value, 2000, started);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStarted(true); },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="unilak-stat-item" ref={ref}>
      <div className="unilak-stat-number">{count.toLocaleString()}{suffix}</div>
      <div className="unilak-stat-label">{label}</div>
    </div>
  );
}

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollTo = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const programs = [
    { icon: '💼', name: 'Business Administration', desc: 'BBA, MBA programs' },
    { icon: '💻', name: 'Computer Science', desc: 'BSc IT, Software Engineering' },
    { icon: '⚖️', name: 'Law', desc: 'LLB, LLM programs' },
    { icon: '📐', name: 'Engineering', desc: 'Civil, Electrical, Mechanical' },
    { icon: '🏥', name: 'Health Sciences', desc: 'Nursing, Public Health' },
    { icon: '🌾', name: 'Agriculture', desc: 'Agronomy, Agribusiness' },
  ];

  const services = [
    { icon: '🎓', title: 'Student Portal', desc: 'Access your academic records, payment history, and personal profile.', link: '/login', cta: 'Login to Portal' },
    { icon: '💳', title: 'Payment Tracking', desc: 'View and track your tuition fee payments in real time.', link: '/login', cta: 'View Payments' },
    { icon: '📋', title: 'Registration', desc: 'Online course registration and academic year enrollment.', link: '#', cta: 'Coming Soon' },
    { icon: '📄', title: 'Transcripts', desc: 'Request official academic transcripts and certificates.', link: '#', cta: 'Coming Soon' },
    { icon: '🏦', title: 'Scholarships', desc: 'Browse and apply for available scholarships and bursaries.', link: '#', cta: 'Coming Soon' },
    { icon: '📞', title: 'Support', desc: 'Get help from our academic and administrative support teams.', link: '#', cta: 'Contact Us' },
  ];

  const activities = [
    { icon: '🏆', title: 'Student Leadership Summit', date: 'March 15, 2026', category: 'Leadership' },
    { icon: '🔬', title: 'Annual Research Week', date: 'April 2–6, 2026', category: 'Research' },
    { icon: '🎭', title: 'Cultural Festival', date: 'May 10, 2026', category: 'Culture' },
    { icon: '⚽', title: 'Inter-University Sports', date: 'June 1–5, 2026', category: 'Sports' },
  ];

  return (
    <div className="unilak-landing">

      {/* ── Navbar ── */}
      <nav className={`unilak-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="unilak-nav-container">
          <div className="unilak-nav-brand">
            <div className="unilak-brand-logo">🎓</div>
            <div>
              <div className="unilak-brand-name">UNILAK</div>
              <div className="unilak-brand-sub">University of Kigali</div>
            </div>
          </div>

          <ul className={`unilak-nav-links ${menuOpen ? 'open' : ''}`}>
            {['home', 'about', 'programs', 'services', 'activities', 'contact'].map((id) => (
              <li key={id}>
                <button onClick={() => scrollTo(id)} className="unilak-nav-link">
                  {id.charAt(0).toUpperCase() + id.slice(1)}
                </button>
              </li>
            ))}
            <li>
              <Link to="/login" className="unilak-nav-login-btn" onClick={() => setMenuOpen(false)}>
                Student Login
              </Link>
            </li>
          </ul>

          <button className="unilak-hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="unilak-hero" id="home">
        <div className="unilak-hero-overlay" />
        <div className="unilak-hero-content">
          <div className="unilak-hero-badge">Est. 2003 · Kigali, Rwanda</div>
          <h1 className="unilak-hero-title">
            WELCOME TO<br />
            <span className="unilak-hero-highlight">UNILAK</span>
          </h1>
          <p className="unilak-hero-subtitle">
            University of Kigali — Shaping Leaders, Transforming Communities
          </p>
          <div className="unilak-hero-actions">
            <Link to="/login" className="unilak-btn-primary">
              Access Student Portal
            </Link>
            <button onClick={() => scrollTo('programs')} className="unilak-btn-outline">
              Explore Programs
            </button>
          </div>
        </div>
        <div className="unilak-hero-scroll" onClick={() => scrollTo('about')}>
          <span>↓</span>
        </div>
      </section>

      {/* ── Stats counter ── */}
      <section className="unilak-stats-bar">
        <CounterStat value={8000} label="Students Enrolled" suffix="+" />
        <CounterStat value={300} label="Academic Staff" suffix="+" />
        <CounterStat value={40} label="Programs Offered" suffix="+" />
        <CounterStat value={20} label="Years of Excellence" suffix="+" />
      </section>

      {/* ── About ── */}
      <section className="unilak-section" id="about">
        <div className="unilak-container">
          <div className="unilak-about-grid">
            <div className="unilak-about-text">
              <span className="unilak-section-badge">About UNILAK</span>
              <h2 className="unilak-section-title">Excellence in Education Since 2003</h2>
              <p>
                The University of Kigali (UNILAK) is a premier private university committed to academic excellence, 
                research, and community engagement. Located in the heart of Kigali, Rwanda, we offer world-class 
                education that prepares graduates for leadership roles in a rapidly changing world.
              </p>
              <p>
                Our mission is to provide affordable, quality higher education that contributes to the socioeconomic 
                development of Rwanda and beyond. We foster critical thinking, innovation, and ethical leadership 
                across all our academic disciplines.
              </p>
              <div className="unilak-about-highlights">
                <div className="unilak-highlight-item">
                  <span className="highlight-icon">✅</span>
                  <span>Accredited by HEC Rwanda</span>
                </div>
                <div className="unilak-highlight-item">
                  <span className="highlight-icon">✅</span>
                  <span>Industry-aligned curriculum</span>
                </div>
                <div className="unilak-highlight-item">
                  <span className="highlight-icon">✅</span>
                  <span>Digital-first learning environment</span>
                </div>
                <div className="unilak-highlight-item">
                  <span className="highlight-icon">✅</span>
                  <span>Strong alumni network</span>
                </div>
              </div>
            </div>
            <div className="unilak-about-visual">
              <div className="unilak-about-card-grid">
                <div className="unilak-about-mini-card blue">
                  <div className="mini-card-icon">🎓</div>
                  <div className="mini-card-label">Graduation Rate</div>
                  <div className="mini-card-value">94%</div>
                </div>
                <div className="unilak-about-mini-card green">
                  <div className="mini-card-icon">💼</div>
                  <div className="mini-card-label">Employment Rate</div>
                  <div className="mini-card-value">87%</div>
                </div>
                <div className="unilak-about-mini-card orange">
                  <div className="mini-card-icon">🔬</div>
                  <div className="mini-card-label">Research Papers</div>
                  <div className="mini-card-value">500+</div>
                </div>
                <div className="unilak-about-mini-card purple">
                  <div className="mini-card-icon">🌍</div>
                  <div className="mini-card-label">Partner Universities</div>
                  <div className="mini-card-value">25+</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Programs ── */}
      <section className="unilak-section unilak-section-alt" id="programs">
        <div className="unilak-container">
          <div className="unilak-section-header">
            <span className="unilak-section-badge">Academic Programs</span>
            <h2 className="unilak-section-title">Our Faculties & Schools</h2>
            <p className="unilak-section-desc">
              Choose from a wide range of undergraduate and postgraduate programs designed for the future.
            </p>
          </div>
          <div className="unilak-programs-grid">
            {programs.map((prog) => (
              <div key={prog.name} className="unilak-program-card">
                <div className="program-card-icon">{prog.icon}</div>
                <h3>{prog.name}</h3>
                <p>{prog.desc}</p>
                <button className="program-card-link">View Programs →</button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Online Services ── */}
      <section className="unilak-section" id="services">
        <div className="unilak-container">
          <div className="unilak-section-header">
            <span className="unilak-section-badge">Online Services</span>
            <h2 className="unilak-section-title">Student Information System</h2>
            <p className="unilak-section-desc">
              Access all university services online — from anywhere, at any time.
            </p>
          </div>
          <div className="unilak-services-grid">
            {services.map((svc) => (
              <div key={svc.title} className="unilak-service-card">
                <div className="service-card-icon">{svc.icon}</div>
                <h3>{svc.title}</h3>
                <p>{svc.desc}</p>
                {svc.link !== '#' ? (
                  <Link to={svc.link} className="service-card-btn">
                    {svc.cta}
                  </Link>
                ) : (
                  <span className="service-card-btn-disabled">{svc.cta}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Activities ── */}
      <section className="unilak-section unilak-section-alt" id="activities">
        <div className="unilak-container">
          <div className="unilak-section-header">
            <span className="unilak-section-badge">Campus Life</span>
            <h2 className="unilak-section-title">Upcoming Activities</h2>
            <p className="unilak-section-desc">
              Stay connected with what's happening on campus.
            </p>
          </div>
          <div className="unilak-activities-grid">
            {activities.map((act) => (
              <div key={act.title} className="unilak-activity-card">
                <div className="activity-icon">{act.icon}</div>
                <div className="activity-category">{act.category}</div>
                <h3>{act.title}</h3>
                <div className="activity-date">📅 {act.date}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="unilak-cta-section">
        <div className="unilak-container">
          <h2>Ready to Access Your Portal?</h2>
          <p>Students and administrators — log in to manage your academic information.</p>
          <Link to="/login" className="unilak-btn-primary unilak-btn-large">
            Sign In Now
          </Link>
        </div>
      </section>

      {/* ── Contact ── */}
      <section className="unilak-section" id="contact">
        <div className="unilak-container">
          <div className="unilak-section-header">
            <span className="unilak-section-badge">Contact Us</span>
            <h2 className="unilak-section-title">Get In Touch</h2>
          </div>
          <div className="unilak-contact-grid">
            <div className="unilak-contact-item">
              <div className="contact-icon">📍</div>
              <h4>Address</h4>
              <p>KN 3 Rd, Kigali, Rwanda<br />P.O. Box 2098</p>
            </div>
            <div className="unilak-contact-item">
              <div className="contact-icon">📞</div>
              <h4>Phone</h4>
              <p>+250 788 123 456<br />+250 252 123 456</p>
            </div>
            <div className="unilak-contact-item">
              <div className="contact-icon">✉️</div>
              <h4>Email</h4>
              <p>info@unilak.ac.rw<br />admissions@unilak.ac.rw</p>
            </div>
            <div className="unilak-contact-item">
              <div className="contact-icon">🕐</div>
              <h4>Office Hours</h4>
              <p>Mon – Fri: 8:00 AM – 5:00 PM<br />Sat: 9:00 AM – 1:00 PM</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="unilak-footer">
        <div className="unilak-container">
          <div className="unilak-footer-grid">
            <div className="unilak-footer-brand">
              <div className="unilak-footer-logo">🎓 UNILAK</div>
              <p>University of Kigali<br />Shaping Leaders, Transforming Communities</p>
            </div>
            <div className="unilak-footer-links">
              <h4>Quick Links</h4>
              <button onClick={() => scrollTo('about')}>About</button>
              <button onClick={() => scrollTo('programs')}>Programs</button>
              <button onClick={() => scrollTo('services')}>Services</button>
              <button onClick={() => scrollTo('activities')}>Activities</button>
            </div>
            <div className="unilak-footer-links">
              <h4>Student Portal</h4>
              <Link to="/login">Login</Link>
              <span>Dashboard</span>
              <span>Payments</span>
              <span>Profile</span>
            </div>
            <div className="unilak-footer-links">
              <h4>Legal</h4>
              <span>Privacy Policy</span>
              <span>Terms of Use</span>
              <span>Accreditation</span>
            </div>
          </div>
          <div className="unilak-footer-bottom">
            <p>© {new Date().getFullYear()} University of Kigali (UNILAK). All rights reserved.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}
