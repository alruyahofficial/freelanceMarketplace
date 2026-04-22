import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useAuth } from '../../hooks/useAuth';
import { Bell, MessageSquare, User, LogOut, PlusCircle, LayoutDashboard, ShieldCheck } from 'lucide-react';
import './Navbar.css';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const unreadCount = useSelector(s => s.notifications.unreadCount);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">⚡</span>
          <span>StudentWork</span>
        </Link>

        <nav className="navbar-links">
          <Link to="/gigs" className="nav-link">Explore</Link>
          {user?.role === 'freelancer' && (
            <Link to="/gigs/create" className="nav-link nav-link-cta">
              <PlusCircle size={16} /> Post a Gig
            </Link>
          )}
        </nav>

        <div className="navbar-actions">
          {isAuthenticated ? (
            <>
              <Link to="/messages" className="icon-btn" data-tooltip="Messages">
                <MessageSquare size={20} />
              </Link>
              <Link to="/dashboard" className="icon-btn" data-tooltip="Notifications" style={{ position: 'relative' }}>
                <Bell size={20} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </Link>
              <div className="navbar-user-menu">
                <button className="navbar-avatar-btn">
                  {user.avatar
                    ? <img src={user.avatar} alt={user.name} className="avatar avatar-sm" />
                    : <div className="avatar avatar-sm avatar-placeholder">{user.name?.[0]?.toUpperCase()}</div>
                  }
                </button>
                <div className="dropdown">
                  <div className="dropdown-header">
                    <span className="dropdown-name">{user.name}</span>
                    <span className="dropdown-role badge badge-primary">{user.role}</span>
                  </div>
                  <div className="divider" style={{ margin: '8px 0' }}></div>
                  <Link to="/dashboard" className="dropdown-item"><LayoutDashboard size={15} /> Dashboard</Link>
                  <Link to={`/profile/${user._id}`} className="dropdown-item"><User size={15} /> My Profile</Link>
                  {user.role === 'admin' && <Link to="/admin" className="dropdown-item"><ShieldCheck size={15} /> Admin Panel</Link>}
                  <div className="divider" style={{ margin: '8px 0' }}></div>
                  <button onClick={handleLogout} className="dropdown-item dropdown-item-danger"><LogOut size={15} /> Logout</button>
                </div>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
