import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

/* ── animated counter ── */
function useCounter(target, duration = 2000, go = false) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!go) return;
    let v = 0;
    const step = Math.ceil(target / (duration / 16));
    const t = setInterval(() => {
      v += step;
      if (v >= target) { setN(target); clearInterval(t); }
      else setN(v);
    }, 16);
    return () => clearInterval(t);
  }, [target, duration, go]);
  return n;
}
function CounterStat({ value, label, suffix = '', icon }) {
  const ref = useRef(null);
  const [go, setGo] = useState(false);
  const n = useCounter(value, 2000, go);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setGo(true); }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div className="ul2-stat" ref={ref}>
      <div className="ul2-stat-icon">{icon}</div>
      <div className="ul2-stat-num">{n.toLocaleString()}{suffix}</div>
      <div className="ul2-stat-lbl">{label}</div>
    </div>
  );
}

/* ── nav data ── */
const NAV_MENUS = [
  {
    label: 'About Us',
    items: [
      { label: 'Who We Are' },
      { label: 'Office of the VC', arrow: true },
      { label: 'Campuses', arrow: true },
      { label: 'Virtual Tour' },
      { label: 'Industry and Foundation Relations' },
      { label: 'Policies' },
      { label: 'Contact Us' },
    ],
  },
  {
    label: 'Admissions',
    items: [
      { label: 'Bank Accounts' },
      { label: 'Entry Requirements' },
      { label: 'Academic Calendar' },
      { label: 'Admission Policy' },
      { label: 'Fees Structure' },
    ],
  },
  {
    label: 'Academics',
    items: [
      { label: 'Visiting Professors' },
      { label: 'NTAC Professors' },
      { label: 'Available Programmes', arrow: true },
      { label: 'Faculty of Computing and Information Sciences', arrow: true },
      { label: 'Faculty of Economic Sciences and Management', arrow: true },
      { label: 'Faculty of Environmental Sciences', arrow: true },
      { label: 'Faculty of Law', arrow: true },
      { label: 'Faculty of Education', arrow: true },
      { label: 'Centers', arrow: true },
      { label: 'Employability', arrow: true },
    ],
  },
  {
    label: 'Research',
    items: [
      { label: 'Research' },
      { label: 'Research Impact' },
      { label: 'Research Projects' },
      { label: 'Research Infrastructure' },
      { label: 'Community Engagement' },
      { label: 'Consultancy' },
      { label: 'Conferences', arrow: true },
      { label: 'Research Database' },
      { label: 'Publications' },
      { label: 'Visiting Researchers' },
    ],
  },
  {
    label: 'Directorates',
    items: [
      { label: 'Directorate of Academic Affairs' },
      { label: 'Directorate of Quality Assurance' },
      { label: 'Directorate of ICT and Online Teaching' },
      { label: 'Directorate of Library Services' },
      { label: 'Public Relations Office' },
      { label: 'Directorate of Research and Consultancy' },
    ],
  },
  {
    label: 'Students Affairs',
    items: [
      { label: 'Office of the Dean of Students' },
      { label: 'Sports and Culture' },
      { label: 'Health' },
      { label: 'Students Hostels' },
      { label: 'Students Code of Conduct' },
      { label: 'Spiritual Life' },
      { label: 'International Students' },
      { label: 'Alumni' },
    ],
  },
  {
    label: 'Media Center',
    items: [
      { label: 'News' },
      { label: 'Tube' },
      { label: 'News Letter' },
    ],
  },
  {
    label: 'International',
    items: [
      { label: 'International News' },
      { label: 'Partnerships' },
      { label: 'Exchange Programs' },
    ],
  },
];

const TOP_BAR_LINKS = [
  { label: 'E-Learning', icon: '💻' },
  { label: 'Library', icon: '📚' },
  { label: 'Journals', icon: '📰' },
  { label: 'Magazine', icon: '📖' },
  { label: 'Staff Emails', icon: '✉️' },
];

export default function Landing() {
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(null); // index or null
  const [scrolled, setScrolled] = useState(false);
  const [burgerOpen, setBurgerOpen] = useState(false);
  const [content, setContent] = useState({});

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/content/public`)
      .then((r) => r.json())
      .then(setContent)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  /* close dropdown on outside click */
  useEffect(() => {
    const fn = () => setOpenMenu(null);
    document.addEventListener('click', fn);
    return () => document.removeEventListener('click', fn);
  }, []);

  const scrollTo = (id) => {
    setBurgerOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const programs = [
    { icon: '💻', name: 'Computing & IT', desc: 'Software Eng., Networks, Data Science', color: '#2563eb' },
    { icon: '💼', name: 'Economic Sciences', desc: 'Business Admin, Accounting, Finance', color: '#059669' },
    { icon: '🌿', name: 'Environmental Sciences', desc: 'Env. Management, Geography', color: '#16a34a' },
    { icon: '⚖️', name: 'Law', desc: 'LLB, Commercial Law, Human Rights', color: '#7c3aed' },
    { icon: '📖', name: 'Education', desc: 'B.Ed, Educational Management', color: '#ea580c' },
    { icon: '🔬', name: 'Research & Innovation', desc: 'Graduate Research, Consultancy', color: '#0891b2' },
  ];

  const services = [
    { icon: '🎓', title: 'Student Portal', desc: 'Access your academic records, payments, and profile online.', link: '/login', cta: 'Open Portal', active: true },
    { icon: '💳', title: 'Fee Payments', desc: 'View, track and verify your tuition fee payments in real time.', link: '/login', cta: 'View Payments', active: true },
    { icon: '🖥️', title: 'E-Learning', desc: 'Access online courses, lectures, and study materials.', link: '#', cta: 'Coming Soon', active: false },
    { icon: '📚', title: 'Library System', desc: 'Search books, journals, and digital resources online.', link: '#', cta: 'Coming Soon', active: false },
    { icon: '📄', title: 'Transcripts', desc: 'Request certified academic transcripts and certificates.', link: '#', cta: 'Coming Soon', active: false },
    { icon: '📋', title: 'Course Registration', desc: 'Register for courses and manage your academic calendar.', link: '#', cta: 'Coming Soon', active: false },
  ];

  const news = [
    { tag: 'Research', title: 'UNILAK Launches New AI Research Lab', date: 'Dec 1, 2026', emoji: '🔬' },
    { tag: 'Events', title: 'Annual Research Week 2026 — April 2–6', date: 'Nov 28, 2026', emoji: '📅' },
    { tag: 'Students', title: 'Student Leadership Summit: Applications Open', date: 'Nov 20, 2026', emoji: '🏆' },
    { tag: 'Partnerships', title: 'UNILAK Signs MOU with Four International Universities', date: 'Nov 15, 2026', emoji: '🌍' },
  ];

  return (
    <div className="ul2-wrap">

      {/* ══ TOP BAR ══ */}
      <div className="ul2-topbar">
        <div className="ul2-topbar-inner">
          <div className="ul2-topbar-left">
            <span className="ul2-topbar-label">🌐 Online Services</span>
          </div>
          <div className="ul2-topbar-right">
            {TOP_BAR_LINKS.map((l) => (
              <a key={l.label} href="#" className="ul2-topbar-link">
                <span>{l.icon}</span> {l.label}
              </a>
            ))}
            <Link to="/login" className="ul2-topbar-portal">Student Login →</Link>
          </div>
        </div>
      </div>

      {/* ══ HEADER BRAND ══ */}
      <div className={`ul2-header ${scrolled ? 'ul2-header-shadow' : ''}`}>
        <div className="ul2-header-inner">
          <div className="ul2-brand">
            <div className="ul2-brand-emblem">
              <span className="ul2-brand-letter">U</span>
            </div>
            <div>
              <div className="ul2-brand-name">UNILAK</div>
              <div className="ul2-brand-tagline">University of Kigali</div>
            </div>
          </div>

          <div className="ul2-header-search">
            <input type="text" placeholder="Search programs, news, services…" className="ul2-search-input" />
            <button className="ul2-search-btn">🔍</button>
          </div>

          <Link to="/login" className="ul2-header-apply-btn">Apply Now</Link>

          <button className="ul2-burger" onClick={() => setBurgerOpen(!burgerOpen)}>
            {burgerOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* ══ MAIN NAV ══ */}
      <nav className={`ul2-mainnav ${scrolled ? 'ul2-mainnav-sticky' : ''}`}>
        <div className="ul2-mainnav-inner">
          {NAV_MENUS.map((menu, idx) => (
            <div
              key={menu.label}
              className={`ul2-dropdown-wrap ${openMenu === idx ? 'ul2-active' : ''}`}
              onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === idx ? null : idx); }}
            >
              <button className="ul2-nav-btn">
                {menu.label}
                <span className={`ul2-nav-chevron ${openMenu === idx ? 'rotated' : ''}`}>›</span>
              </button>
              {openMenu === idx && (
                <div className="ul2-dropdown">
                  {menu.items.map((item) => (
                    <a key={item.label} href="#" className="ul2-dropdown-item" onClick={(e) => { e.preventDefault(); setOpenMenu(null); }}>
                      <span>{item.label}</span>
                      {item.arrow && <span className="ul2-item-arrow">›</span>}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </nav>

      {/* ══ MOBILE BURGER MENU ══ */}
      {burgerOpen && (
        <div className="ul2-mobile-menu">
          {NAV_MENUS.map((menu, idx) => (
            <div key={menu.label} className="ul2-mob-group">
              <button
                className="ul2-mob-heading"
                onClick={() => setMobileOpen(mobileOpen === idx ? null : idx)}
              >
                {menu.label}
                <span className={`ul2-nav-chevron ${mobileOpen === idx ? 'rotated' : ''}`}>›</span>
              </button>
              {mobileOpen === idx && (
                <div className="ul2-mob-items">
                  {menu.items.map((item) => (
                    <a key={item.label} href="#" className="ul2-mob-item">
                      {item.label} {item.arrow && <span>›</span>}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="ul2-mob-portal">
            <Link to="/login" onClick={() => setBurgerOpen(false)}>🎓 Student Login</Link>
          </div>
        </div>
      )}

      {/* ══ HERO ══ */}
      <section className="ul2-hero" id="home">
        <div className="ul2-hero-bg" />
        <div className="ul2-hero-content">
          <div className="ul2-hero-eyebrow">Est. 2003 · Kigali, Rwanda · HEC Accredited</div>
          <h1 className="ul2-hero-title">
            {content?.hero?.title ?? <>Shaping Leaders,<br /><em>Transforming</em> Communities</>}
          </h1>
          <p className="ul2-hero-sub">
            {content?.hero?.subtitle ?? 'The University of Kigali offers world-class undergraduate and postgraduate programs that prepare you for a future without limits.'}
          </p>
          <div className="ul2-hero-btns">
            <Link to="/login" className="ul2-btn-gold">Access Student Portal</Link>
            <button onClick={() => scrollTo('programs')} className="ul2-btn-ghost">View Programs</button>
          </div>
        </div>
        <div className="ul2-hero-cards">
          <div className="ul2-hero-card">
            <div className="ul2-hcard-num">8,000<span>+</span></div>
            <div className="ul2-hcard-lbl">Students Enrolled</div>
          </div>
          <div className="ul2-hero-card">
            <div className="ul2-hcard-num">40<span>+</span></div>
            <div className="ul2-hcard-lbl">Degree Programs</div>
          </div>
          <div className="ul2-hero-card">
            <div className="ul2-hcard-num">300<span>+</span></div>
            <div className="ul2-hcard-lbl">Academic Staff</div>
          </div>
          <div className="ul2-hero-card">
            <div className="ul2-hcard-num">25<span>+</span></div>
            <div className="ul2-hcard-lbl">Partner Universities</div>
          </div>
        </div>
      </section>

      {/* ══ STATS ══ */}
      <section className="ul2-stats-section">
        <div className="ul2-container">
          <CounterStat value={parseInt(content?.stats?.students) || 8000} label="Students" suffix="+" icon="🎓" />
          <div className="ul2-stats-divider" />
          <CounterStat value={parseInt(content?.stats?.staff) || 300} label="Academic Staff" suffix="+" icon="👨‍🏫" />
          <div className="ul2-stats-divider" />
          <CounterStat value={parseInt(content?.stats?.programs) || 40} label="Programs" suffix="+" icon="📚" />
          <div className="ul2-stats-divider" />
          <CounterStat value={94} label="Graduation Rate" suffix="%" icon="🏆" />
          <div className="ul2-stats-divider" />
          <CounterStat value={25} label="Partnerships" suffix="+" icon="🌍" />
        </div>
      </section>

      {/* ══ ABOUT ══ */}
      <section className="ul2-section" id="about">
        <div className="ul2-container ul2-about-grid">
          <div className="ul2-about-text">
            <div className="ul2-pill">About UNILAK</div>
            <h2>Excellence in Education Since 2003</h2>
            <p>
              {content?.about?.text1 ?? 'The University of Kigali (UNILAK) is a premier private university committed to academic excellence, research, and community engagement. Located in the heart of Kigali, Rwanda, we prepare graduates for leadership in a rapidly changing world.'}
            </p>
            <p>
              {content?.about?.text2 ?? "Our mission: affordable, quality higher education that drives Rwanda's socioeconomic development. We foster critical thinking, innovation, and ethical leadership across every discipline."}
            </p>
            <ul className="ul2-checklist">
              <li>Accredited by the Higher Education Council (HEC) Rwanda</li>
              <li>Industry-aligned, employment-ready curriculum</li>
              <li>Digital-first, blended learning environment</li>
              <li>Vibrant 25,000+ alumni network across Africa</li>
            </ul>
            <button onClick={() => scrollTo('programs')} className="ul2-btn-gold">
              Explore Programs →
            </button>
          </div>
          <div className="ul2-about-visual">
            <div className="ul2-av-main">
              <div className="ul2-av-badge">
                <span className="ul2-av-badge-num">{parseInt(content?.stats?.years) || 20}<sup>+</sup></span>
                <span className="ul2-av-badge-txt">Years of Excellence</span>
              </div>
              <div className="ul2-av-grid">
                {[
                  { icon: '🎓', val: '94%', lbl: 'Graduation Rate' },
                  { icon: '💼', val: '87%', lbl: 'Employment Rate' },
                  { icon: '🔬', val: '500+', lbl: 'Research Papers' },
                  { icon: '🏅', val: 'HEC', lbl: 'Accredited' },
                ].map((c) => (
                  <div key={c.lbl} className="ul2-av-card">
                    <div className="ul2-av-card-icon">{c.icon}</div>
                    <div className="ul2-av-card-val">{c.val}</div>
                    <div className="ul2-av-card-lbl">{c.lbl}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ PROGRAMS ══ */}
      <section className="ul2-section ul2-bg-alt" id="programs">
        <div className="ul2-container">
          <div className="ul2-section-hdr">
            <div className="ul2-pill">Our Faculties</div>
            <h2>Academic Programs</h2>
            <p>Six faculties offering undergraduate and postgraduate degrees aligned with industry needs.</p>
          </div>
          <div className="ul2-programs-grid">
            {programs.map((p) => (
              <div key={p.name} className="ul2-prog-card" style={{ '--prog-color': p.color }}>
                <div className="ul2-prog-icon">{p.icon}</div>
                <h3>{p.name}</h3>
                <p>{p.desc}</p>
                <a href="#" className="ul2-prog-link">Learn more →</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ ONLINE SERVICES ══ */}
      <section className="ul2-section" id="services">
        <div className="ul2-container">
          <div className="ul2-section-hdr">
            <div className="ul2-pill">Digital Campus</div>
            <h2>Online Services</h2>
            <p>Everything you need, one click away — manage your academic life from anywhere.</p>
          </div>
          <div className="ul2-services-grid">
            {services.map((s) => (
              <div key={s.title} className={`ul2-svc-card ${s.active ? 'ul2-svc-active' : ''}`}>
                <div className="ul2-svc-icon">{s.icon}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
                {s.active
                  ? <Link to={s.link} className="ul2-svc-btn">{s.cta} →</Link>
                  : <span className="ul2-svc-btn-off">{s.cta}</span>
                }
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ NEWS ══ */}
      <section className="ul2-section ul2-bg-alt" id="activities">
        <div className="ul2-container">
          <div className="ul2-section-hdr">
            <div className="ul2-pill">Media Center</div>
            <h2>Latest News & Events</h2>
            <p>Stay up to date with UNILAK's research, student life, and partnerships.</p>
          </div>
          <div className="ul2-news-grid">
            {news.map((n) => (
              <div key={n.title} className="ul2-news-card">
                <div className="ul2-news-emoji">{n.emoji}</div>
                <div className="ul2-news-tag">{n.tag}</div>
                <h3>{n.title}</h3>
                <div className="ul2-news-date">{n.date}</div>
                <a href="#" className="ul2-news-link">Read more →</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ CTA ══ */}
      <section className="ul2-cta">
        <div className="ul2-container">
          <div className="ul2-cta-inner">
            <div>
              <h2>Ready to Join UNILAK?</h2>
              <p>Log in to your student portal or start your application today.</p>
            </div>
            <div className="ul2-cta-btns">
              <Link to="/login" className="ul2-btn-gold">Student Portal</Link>
              <button onClick={() => scrollTo('about')} className="ul2-btn-ghost-dark">Learn More</button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ CONTACT ══ */}
      <section className="ul2-section" id="contact">
        <div className="ul2-container">
          <div className="ul2-section-hdr">
            <div className="ul2-pill">Contact Us</div>
            <h2>Get In Touch</h2>
          </div>
          <div className="ul2-contact-grid">
            {[
              { icon: '📍', title: 'Address', lines: (content?.contact?.address || 'KN 3 Rd, Kigali, Rwanda\nP.O. Box 2098').split('\n') },
              { icon: '📞', title: 'Phone', lines: (content?.contact?.phone || '+250 788 123 456\n+250 252 123 456').split('\n') },
              { icon: '✉️', title: 'Email', lines: (content?.contact?.email || 'info@unilak.ac.rw\nadmissions@unilak.ac.rw').split('\n') },
              { icon: '🕐', title: 'Office Hours', lines: (content?.contact?.hours || 'Mon – Fri: 8:00 AM – 5:00 PM\nSat: 9:00 AM – 1:00 PM').split('\n') },
            ].map((c) => (
              <div key={c.title} className="ul2-contact-card">
                <div className="ul2-contact-icon">{c.icon}</div>
                <h4>{c.title}</h4>
                {c.lines.map((l) => <p key={l}>{l}</p>)}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ FOOTER ══ */}
      <footer className="ul2-footer">
        <div className="ul2-container">
          <div className="ul2-footer-grid">
            <div className="ul2-footer-brand">
              <div className="ul2-footer-logo">
                <span className="ul2-fl-letter">U</span>
                <span>UNILAK</span>
              </div>
              <p>University of Kigali<br />Shaping Leaders, Transforming Communities</p>
              <div className="ul2-footer-socials">
                {['f', 't', 'in', 'yt'].map((s) => (
                  <a key={s} href="#" className="ul2-social">{s}</a>
                ))}
              </div>
            </div>
            <div className="ul2-footer-col">
              <h4>About</h4>
              {['Who We Are', 'Office of the VC', 'Campuses', 'Virtual Tour', 'Policies'].map((l) => (
                <a key={l} href="#">{l}</a>
              ))}
            </div>
            <div className="ul2-footer-col">
              <h4>Academics</h4>
              {['Available Programmes', 'Faculty of Computing', 'Faculty of Law', 'Faculty of Education', 'Research'].map((l) => (
                <a key={l} href="#">{l}</a>
              ))}
            </div>
            <div className="ul2-footer-col">
              <h4>Students</h4>
              {['Student Portal', 'Admissions', 'Fees Structure', 'Students Hostels', 'Alumni'].map((l) => (
                l === 'Student Portal'
                  ? <Link key={l} to="/login">{l}</Link>
                  : <a key={l} href="#">{l}</a>
              ))}
            </div>
            <div className="ul2-footer-col">
              <h4>Quick Links</h4>
              {['E-Learning', 'Library', 'Journals', 'Staff Emails', 'Media Center'].map((l) => (
                <a key={l} href="#">{l}</a>
              ))}
            </div>
          </div>
          <div className="ul2-footer-bottom">
            <p>© {new Date().getFullYear()} University of Kigali (UNILAK). All rights reserved.</p>
            <div className="ul2-footer-legal">
              <a href="#">Privacy Policy</a>
              <a href="#">Terms of Use</a>
              <a href="#">Accreditation</a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
