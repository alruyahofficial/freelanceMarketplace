import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMyOrders } from '../../store/slices/orderSlice';
import { Package, PlusCircle, TrendingUp, DollarSign, Star } from 'lucide-react';
import { gigAPI } from '../../api';
import { useState } from 'react';
import GigCard from '../../components/gig/GigCard';
import './Dashboard.css';

const STATUS_COLOR = {
  pending_payment: 'warning', active: 'primary', revision: 'warning',
  delivered: 'secondary', completed: 'success', cancelled: 'danger', disputed: 'danger',
};

export default function FreelancerDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const { myOrders, isLoading } = useSelector(s => s.orders);
  const [myGigs, setMyGigs] = useState([]);

  useEffect(() => {
    dispatch(fetchMyOrders());
    gigAPI.getMy().then(r => setMyGigs(r.data.data || []));
  }, []);

  const activeOrders = myOrders.filter(o => ['active', 'revision', 'delivered'].includes(o.status));
  const earnings = myOrders.filter(o => o.status === 'completed').reduce((sum, o) => sum + (o.freelancerEarning || 0), 0);

  return (
    <div className="page fade-in">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>Dashboard, {user?.name?.split(' ')[0]} ⚡</h1>
            <p>Track your orders, earnings and gigs</p>
          </div>
          <Link to="/gigs/create" className="btn btn-primary"><PlusCircle size={16} /> New Gig</Link>
        </div>

        {/* Stats */}
        <div className="dashboard-stats">
          <div className="stat-card card">
            <div className="stat-card-icon" style={{ background: 'rgba(99,102,241,0.1)' }}><Package size={20} style={{ color: 'var(--color-primary)' }} /></div>
            <div><div className="stat-card-num">{activeOrders.length}</div><div className="stat-card-label">Active Orders</div></div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-icon" style={{ background: 'rgba(16,185,129,0.1)' }}><DollarSign size={20} style={{ color: 'var(--color-success)' }} /></div>
            <div><div className="stat-card-num">₹{earnings.toLocaleString()}</div><div className="stat-card-label">Total Earned</div></div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-icon" style={{ background: 'rgba(245,158,11,0.1)' }}><Star size={20} style={{ color: 'var(--color-accent)' }} /></div>
            <div><div className="stat-card-num">{user?.rating?.avg?.toFixed(1) || '—'}</div><div className="stat-card-label">Avg Rating</div></div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-icon" style={{ background: 'rgba(14,165,233,0.1)' }}><TrendingUp size={20} style={{ color: 'var(--color-secondary)' }} /></div>
            <div><div className="stat-card-num">{myGigs.length}</div><div className="stat-card-label">Active Gigs</div></div>
          </div>
        </div>

        {/* Incoming Orders */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 32 }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: '1.1rem' }}>Incoming Orders</h2>
          </div>
          {isLoading
            ? <div style={{ padding: 40, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
            : myOrders.length === 0
            ? <div className="empty-state"><Package size={40} style={{ color: 'var(--color-text-dim)', margin: '0 auto 16px' }} /><h3>No orders yet</h3><p>Create great gigs to start receiving orders</p></div>
            : (
              <div className="orders-table">
                {myOrders.slice(0, 8).map(order => (
                  <div key={order._id} className="order-row" onClick={() => navigate(`/orders/${order._id}`)}>
                    <div className="order-row-main">
                      <div className="avatar avatar-sm avatar-placeholder">{order.clientId?.name?.[0]}</div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{order.gigId?.title || 'Order'}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>from {order.clientId?.name}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span className={`badge badge-${STATUS_COLOR[order.status] || 'secondary'}`}>{order.status?.replace(/_/g, ' ')}</span>
                      <span style={{ fontWeight: 600 }}>₹{order.freelancerEarning?.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </div>

        {/* My Gigs */}
        <h2 style={{ marginBottom: 20 }}>My Gigs</h2>
        {myGigs.length === 0
          ? <div className="empty-state"><h3>No gigs yet</h3><p>Create your first gig to start earning</p><Link to="/gigs/create" className="btn btn-primary">Create a Gig</Link></div>
          : <div className="gig-grid">
              {myGigs.map(g => <GigCard key={g._id} gig={g} />)}
            </div>
        }
      </div>
    </div>
  );
}
