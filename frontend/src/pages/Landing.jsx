import { Link } from 'react-router-dom';

const features = [
  {
    icon: '🎓',
    title: 'Student Management',
    desc: 'Add, edit, search and manage all student records in one place. Full profile with program and year tracking.',
  },
  {
    icon: '💰',
    title: 'Payment Tracking',
    desc: 'Record and monitor every payment. Instantly know who has paid and who is pending with real-time status.',
  },
  {
    icon: '📊',
    title: 'Dashboard Analytics',
    desc: 'Get a live overview of total students, payments collected, and unpaid balances at a glance.',
  },
  {
    icon: '🔍',
    title: 'Smart Search',
    desc: 'Find any student or payment instantly by name, ID, or reference number.',
  },
  {
    icon: '🔒',
    title: 'Secure & Private',
    desc: 'JWT authentication and bcrypt-hashed passwords keep your data protected at all times.',
  },
  {
    icon: '📱',
    title: 'Works Everywhere',
    desc: 'Fully responsive design that works on desktop, tablet, and mobile.',
  },
];

const stats = [
  { value: '100%', label: 'Web Based' },
  { value: 'Real-time', label: 'Payment Status' },
  { value: 'Secure', label: 'JWT Auth' },
  { value: 'Free', label: 'To Deploy' },
];

export default function Landing() {
  return (
    <div className="landing">

      {/* ── NAV ── */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <span className="landing-brand">🏛️ Student Tax MIS</span>
          <Link to="/login" className="btn btn-primary btn-sm">Login</Link>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-hero-badge">Student Management System</div>
          <h1 className="landing-hero-title">
            Manage Student Tax &amp;<br />Fee Payments with Ease
          </h1>
          <p className="landing-hero-sub">
            A clean, fast, and secure web system for tracking student payments,
            managing records, and generating real-time reports — all from one dashboard.
          </p>
          <div className="landing-hero-actions">
            <Link to="/login" className="btn landing-btn-hero">
              Go to Dashboard →
            </Link>
            <a href="#features" className="btn landing-btn-ghost">
              See Features
            </a>
          </div>
        </div>

        {/* decorative circles */}
        <div className="hero-blob hero-blob-1" />
        <div className="hero-blob hero-blob-2" />
      </section>

      {/* ── STATS STRIP ── */}
      <section className="landing-stats">
        {stats.map((s) => (
          <div key={s.label} className="landing-stat">
            <span className="landing-stat-value">{s.value}</span>
            <span className="landing-stat-label">{s.label}</span>
          </div>
        ))}
      </section>

      {/* ── FEATURES ── */}
      <section className="landing-features" id="features">
        <div className="landing-section-inner">
          <p className="landing-section-tag">Features</p>
          <h2 className="landing-section-title">Everything you need to manage student payments</h2>
          <p className="landing-section-sub">
            Built for school administrators who need a simple, reliable system without the complexity.
          </p>
          <div className="landing-features-grid">
            {features.map((f) => (
              <div key={f.title} className="landing-feature-card">
                <span className="landing-feature-icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="landing-how">
        <div className="landing-section-inner">
          <p className="landing-section-tag">How it works</p>
          <h2 className="landing-section-title">Up and running in minutes</h2>
          <div className="landing-steps">
            <div className="landing-step">
              <div className="step-num">1</div>
              <h3>Log In</h3>
              <p>Access the admin dashboard securely with your email and password.</p>
            </div>
            <div className="landing-step-arrow">→</div>
            <div className="landing-step">
              <div className="step-num">2</div>
              <h3>Add Students</h3>
              <p>Register students with their program, year, and contact details.</p>
            </div>
            <div className="landing-step-arrow">→</div>
            <div className="landing-step">
              <div className="step-num">3</div>
              <h3>Record Payments</h3>
              <p>Track every payment with reference numbers and PAID / PENDING status.</p>
            </div>
            <div className="landing-step-arrow">→</div>
            <div className="landing-step">
              <div className="step-num">4</div>
              <h3>View Reports</h3>
              <p>See totals, unpaid students, and recent activity on the dashboard.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="landing-cta">
        <div className="landing-cta-inner">
          <h2>Ready to get started?</h2>
          <p>Log in to your dashboard and start managing student payments today.</p>
          <Link to="/login" className="btn landing-btn-hero">
            Go to Dashboard →
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="landing-footer">
        <p>© 2026 Student Tax MIS. Built with React &amp; Node.js.</p>
      </footer>

    </div>
  );
}
