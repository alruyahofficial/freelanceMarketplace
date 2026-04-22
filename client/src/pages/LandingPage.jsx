import { Link } from 'react-router-dom';
import { ArrowRight, Star, Shield, Zap, Users, Code, Palette, PenTool, BarChart } from 'lucide-react';
import './LandingPage.css';

const CATEGORIES = [
  { icon: <Code size={24} />, label: 'Web Development', slug: 'web-development' },
  { icon: <Palette size={24} />, label: 'UI/UX Design', slug: 'ui-ux-design' },
  { icon: <PenTool size={24} />, label: 'Content Writing', slug: 'content-writing' },
  { icon: <BarChart size={24} />, label: 'Digital Marketing', slug: 'digital-marketing' },
];

const TESTIMONIALS = [
  { name: 'Ananya S.', role: 'Startup Founder', text: 'Found an incredible React developer through StudentWork. Fast, affordable, and professional quality!', rating: 5 },
  { name: 'Rahul M.', role: 'Freelancer, IIT Delhi', text: 'Earned ₹45,000 in my first month. This platform is a game-changer for students!', rating: 5 },
  { name: 'Priya K.', role: 'E-commerce Owner', text: 'Got my logo redesigned for ₹800. The quality was on par with agencies charging 10x more.', rating: 5 },
];

const Stars = ({ count = 5 }) => (
  <div className="stars">{Array.from({ length: count }).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}</div>
);

export default function LandingPage() {
  return (
    <div className="landing">
      {/* HERO */}
      <section className="hero">
        <div className="hero-glow" />
        <div className="container hero-content">
          <div className="hero-badge">
            <Zap size={14} /> Trusted by 2,000+ students & clients
          </div>
          <h1 className="hero-title">
            Work with talented<br />
            <span className="gradient-text">student freelancers</span>
          </h1>
          <p className="hero-subtitle">
            India's first freelance marketplace built exclusively for students.
            Get quality work done at student-friendly prices.
          </p>
          <div className="hero-cta">
            <Link to="/gigs" className="btn btn-primary btn-lg">
              Browse Gigs <ArrowRight size={18} />
            </Link>
            <Link to="/register" className="btn btn-secondary btn-lg">
              Start Freelancing
            </Link>
          </div>
          <div className="hero-stats">
            <div className="stat"><span className="stat-num">2,000+</span><span className="stat-label">Freelancers</span></div>
            <div className="stat-divider" />
            <div className="stat"><span className="stat-num">₹50L+</span><span className="stat-label">Paid Out</span></div>
            <div className="stat-divider" />
            <div className="stat"><span className="stat-num">5,000+</span><span className="stat-label">Orders Done</span></div>
            <div className="stat-divider" />
            <div className="stat"><span className="stat-num">4.8★</span><span className="stat-label">Avg Rating</span></div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="section">
        <div className="container">
          <div className="section-title">
            <h2>Explore Popular Categories</h2>
            <p>From code to creative — find the talent you need</p>
          </div>
          <div className="categories-grid">
            {CATEGORIES.map(cat => (
              <Link to={`/gigs?category=${cat.slug}`} key={cat.slug} className="category-card card card-hover">
                <div className="category-icon">{cat.icon}</div>
                <span>{cat.label}</span>
                <ArrowRight size={16} className="category-arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* WHY US */}
      <section className="section features-section">
        <div className="container">
          <div className="section-title">
            <h2>Why StudentWork?</h2>
            <p>Built specifically for India's student ecosystem</p>
          </div>
          <div className="features-grid">
            <div className="feature-card card">
              <div className="feature-icon"><Shield size={28} /></div>
              <h3>Secure Escrow Payments</h3>
              <p>Your money is held safely until you approve the delivered work. Zero risk.</p>
            </div>
            <div className="feature-card card">
              <div className="feature-icon"><Zap size={28} /></div>
              <h3>Lightning-Fast Hiring</h3>
              <p>Browse, chat, order, and get work delivered — all in one seamless platform.</p>
            </div>
            <div className="feature-card card">
              <div className="feature-icon"><Users size={28} /></div>
              <h3>Verified Student Talent</h3>
              <p>Every freelancer is a verified student. Fresh ideas, modern skills, great energy.</p>
            </div>
            <div className="feature-card card">
              <div className="feature-icon"><Star size={28} /></div>
              <h3>Quality Guaranteed</h3>
              <p>Transparent reviews, real ratings, and a dedicated dispute resolution team.</p>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="section">
        <div className="container">
          <div className="section-title">
            <h2>Loved by Freelancers & Clients</h2>
          </div>
          <div className="testimonials-grid">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="testimonial-card card">
                <Stars count={t.rating} />
                <p className="testimonial-text">"{t.text}"</p>
                <div className="testimonial-author">
                  <div className="avatar avatar-sm avatar-placeholder">{t.name[0]}</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="section">
        <div className="container">
          <div className="cta-banner card">
            <div className="cta-glow" />
            <h2>Ready to get started?</h2>
            <p>Join thousands of students building their careers and businesses on StudentWork.</p>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/register?role=client" className="btn btn-primary btn-lg">Hire a Freelancer</Link>
              <Link to="/register?role=freelancer" className="btn btn-secondary btn-lg">Start Earning</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
