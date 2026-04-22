import { useEffect, useState } from 'react';
import { adminAPI } from '../../api';
import { Users, Package, DollarSign, AlertTriangle, ToggleLeft, ToggleRight } from 'lucide-react';
import toast from 'react-hot-toast';
import './AdminPanel.css';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [tab, setTab] = useState('stats');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    adminAPI.getStats().then(r => setStats(r.data.data));
    adminAPI.getUsers().then(r => setUsers(r.data.data || []));
    adminAPI.getDisputes().then(r => setDisputes(r.data.data || []));
  }, []);

  const toggleUser = async (id) => {
    try {
      const r = await adminAPI.toggleUser(id);
      setUsers(us => us.map(u => u._id === id ? r.data.data : u));
      toast.success('User status updated');
    } catch { toast.error('Action failed'); }
  };

  const resolveDispute = async (id, resolution) => {
    try {
      await adminAPI.resolveDispute(id, resolution);
      setDisputes(d => d.filter(o => o._id !== id));
      toast.success(`Dispute resolved: ${resolution}`);
    } catch { toast.error('Resolution failed'); }
  };

  return (
    <div className="page fade-in">
      <div className="container">
        <h1 style={{ marginBottom: 8 }}>Admin Panel</h1>
        <p style={{ marginBottom: 28 }}>Platform management and oversight</p>

        {/* Tabs */}
        <div className="admin-tabs">
          {['stats', 'users', 'disputes'].map(t => (
            <button key={t} className={`admin-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>
              {t}
              {t === 'disputes' && disputes.length > 0 && <span className="notif-badge" style={{ position: 'relative', top: 0, right: 0, marginLeft: 6 }}>{disputes.length}</span>}
            </button>
          ))}
        </div>

        {tab === 'stats' && stats && (
          <div>
            <div className="dashboard-stats">
              {stats.users?.map(u => (
                <div key={u._id} className="stat-card card">
                  <div className="stat-card-icon" style={{ background: 'rgba(99,102,241,0.1)' }}><Users size={20} style={{ color: 'var(--color-primary)' }} /></div>
                  <div><div className="stat-card-num">{u.count}</div><div className="stat-card-label" style={{ textTransform: 'capitalize' }}>{u._id}s</div></div>
                </div>
              ))}
              <div className="stat-card card">
                <div className="stat-card-icon" style={{ background: 'rgba(16,185,129,0.1)' }}><DollarSign size={20} style={{ color: 'var(--color-success)' }} /></div>
                <div><div className="stat-card-num">₹{(stats.revenue?.total || 0).toLocaleString()}</div><div className="stat-card-label">Total Revenue</div></div>
              </div>
              <div className="stat-card card">
                <div className="stat-card-icon" style={{ background: 'rgba(245,158,11,0.1)' }}><DollarSign size={20} style={{ color: 'var(--color-accent)' }} /></div>
                <div><div className="stat-card-num">₹{(stats.revenue?.fees || 0).toLocaleString()}</div><div className="stat-card-label">Platform Fees</div></div>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="avatar avatar-sm avatar-placeholder" style={{ fontSize: '0.75rem' }}>{u.name?.[0]}</div>
                      {u.name}
                    </div></td>
                    <td style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>{u.email}</td>
                    <td><span className="badge badge-primary">{u.role}</span></td>
                    <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => toggleUser(u._id)}>
                      {u.isActive ? <ToggleRight size={18} style={{ color: 'var(--color-success)' }} /> : <ToggleLeft size={18} />}
                    </button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'disputes' && (
          <div>
            {disputes.length === 0
              ? <div className="empty-state"><AlertTriangle size={40} style={{ color: 'var(--color-text-dim)', margin: '0 auto 16px' }} /><h3>No active disputes</h3><p>All disputes have been resolved</p></div>
              : disputes.map(order => (
                <div key={order._id} className="card" style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>{order.gigId?.title}</h3>
                      <p style={{ fontSize: '0.85rem' }}>Client: {order.clientId?.name} · Freelancer: {order.freelancerId?.name}</p>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-danger)', marginTop: 6 }}>{order.disputeReason}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-danger btn-sm" onClick={() => resolveDispute(order._id, 'refund')}>Refund Client</button>
                      <button className="btn btn-primary btn-sm" onClick={() => resolveDispute(order._id, 'release')}>Release to Freelancer</button>
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        )}
      </div>
    </div>
  );
}
