import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div className="fade-in">
        <div style={{ fontSize: '6rem', marginBottom: 16 }}>🔍</div>
        <h1 style={{ fontSize: '3rem', marginBottom: 8 }}>404</h1>
        <h2 style={{ marginBottom: 8 }}>Page not found</h2>
        <p style={{ marginBottom: 32 }}>The page you're looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn btn-primary btn-lg">Go Home</Link>
      </div>
    </div>
  );
}
