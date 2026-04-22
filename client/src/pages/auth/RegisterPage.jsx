import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Eye, EyeOff, Zap, Briefcase, User } from 'lucide-react';
import './AuthPages.css';

export default function RegisterPage() {
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'client' });
  const [show, setShow] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await register(form);
    if (!result.error) navigate('/login');
  };

  return (
    <div className="auth-page">
      <div className="auth-glow" />
      <div className="auth-card card fade-in">
        <div className="auth-logo"><Zap size={28} /> StudentWork</div>
        <h1 className="auth-title">Create your account</h1>
        <p className="auth-subtitle">Join 2,000+ students on the platform</p>

        {/* Role Selector */}
        <div className="role-selector">
          <button
            id="role-client"
            type="button"
            className={`role-btn ${form.role === 'client' ? 'active' : ''}`}
            onClick={() => setForm({ ...form, role: 'client' })}
          >
            <User size={20} /> I want to hire
          </button>
          <button
            id="role-freelancer"
            type="button"
            className={`role-btn ${form.role === 'freelancer' ? 'active' : ''}`}
            onClick={() => setForm({ ...form, role: 'freelancer' })}
          >
            <Briefcase size={20} /> I want to work
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input id="reg-name" type="text" className="form-input" placeholder="Your name"
              value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input id="reg-email" type="email" className="form-input" placeholder="you@example.com"
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input id="reg-password" type={show ? 'text' : 'password'} className="form-input"
                placeholder="Min. 8 characters" value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })} required
                style={{ paddingRight: '44px' }} minLength={8} />
              <button type="button" className="password-toggle" onClick={() => setShow(!show)}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button id="reg-submit" type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isLoading}>
            {isLoading ? <span className="spinner" style={{ width: 18, height: 18 }} /> : `Create Account as ${form.role === 'client' ? 'Client' : 'Freelancer'}`}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login" className="auth-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
