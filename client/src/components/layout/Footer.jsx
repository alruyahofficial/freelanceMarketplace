import { Link } from 'react-router-dom';

const Footer = () => (
  <footer style={{
    borderTop: '1px solid var(--color-border)',
    padding: '48px 0 24px',
    marginTop: 'auto',
    background: 'var(--color-bg-2)',
  }}>
    <div className="container">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '40px', marginBottom: '40px' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.2rem', marginBottom: '12px' }}>
            ⚡ StudentWork
          </div>
          <p style={{ fontSize: '0.875rem' }}>The platform connecting talented student freelancers with clients who care about quality.</p>
        </div>
        <div>
          <h4 style={{ marginBottom: '12px', fontSize: '0.9rem', color: 'var(--color-text)' }}>Platform</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Link to="/gigs" style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Browse Gigs</Link>
            <Link to="/register" style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Become a Freelancer</Link>
          </div>
        </div>
        <div>
          <h4 style={{ marginBottom: '12px', fontSize: '0.9rem', color: 'var(--color-text)' }}>Company</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', cursor: 'pointer' }}>About Us</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', cursor: 'pointer' }}>Terms of Service</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', cursor: 'pointer' }}>Privacy Policy</span>
          </div>
        </div>
      </div>
      <div className="divider" />
      <p style={{ textAlign: 'center', fontSize: '0.8rem' }}>
        © {new Date().getFullYear()} StudentWork. Built with ⚡ for student freelancers.
      </p>
    </div>
  </footer>
);

export default Footer;
