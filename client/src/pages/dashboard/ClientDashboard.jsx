import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMyOrders } from '../../store/slices/orderSlice';
import { Package, MessageSquare, PlusCircle, Star, DollarSign } from 'lucide-react';
import './Dashboard.css';

const STATUS_COLOR = {
  pending_payment: 'warning', active: 'primary', revision: 'warning',
  delivered: 'secondary', completed: 'success', cancelled: 'danger', disputed: 'danger',
};

export default function ClientDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const { myOrders, isLoading } = useSelector(s => s.orders);

  useEffect(() => { dispatch(fetchMyOrders()); }, []);

  const activeOrders = myOrders.filter(o => ['active', 'revision', 'delivered'].includes(o.status));
  const completedOrders = myOrders.filter(o => o.status === 'completed');
  const totalSpent = completedOrders.reduce((sum, o) => sum + o.price, 0);

  return (
    <div className="page fade-in">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
            <p>Manage your orders and find great talent</p>
          </div>
          <Link to="/gigs" className="btn btn-primary"><PlusCircle size={16} /> Browse Gigs</Link>
        </div>

        {/* Stats */}
        <div className="dashboard-stats">
          <div className="stat-card card">
            <div className="stat-card-icon" style={{ background: 'rgba(99,102,241,0.1)' }}><Package size={20} style={{ color: 'var(--color-primary)' }} /></div>
            <div><div className="stat-card-num">{activeOrders.length}</div><div className="stat-card-label">Active Orders</div></div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-icon" style={{ background: 'rgba(16,185,129,0.1)' }}><Star size={20} style={{ color: 'var(--color-success)' }} /></div>
            <div><div className="stat-card-num">{completedOrders.length}</div><div className="stat-card-label">Completed</div></div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-icon" style={{ background: 'rgba(245,158,11,0.1)' }}><DollarSign size={20} style={{ color: 'var(--color-accent)' }} /></div>
            <div><div className="stat-card-num">₹{totalSpent.toLocaleString()}</div><div className="stat-card-label">Total Spent</div></div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: '1.1rem' }}>My Orders</h2>
          </div>
          {isLoading
            ? <div style={{ padding: 40, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
            : myOrders.length === 0
            ? <div className="empty-state"><Package size={40} style={{ color: 'var(--color-text-dim)', margin: '0 auto 16px' }} /><h3>No orders yet</h3><p>Browse gigs and place your first order</p><Link to="/gigs" className="btn btn-primary">Browse Gigs</Link></div>
            : (
              <div className="orders-table">
                {myOrders.slice(0, 10).map(order => (
                  <div key={order._id} className="order-row" onClick={() => navigate(`/orders/${order._id}`)}>
                    <div className="order-row-main">
                      {order.gigId?.gallery?.[0]
                        ? <img src={order.gigId.gallery[0]} alt="" style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 6 }} />
                        : <div style={{ width: 48, height: 36, background: 'var(--color-surface-2)', borderRadius: 6 }}></div>
                      }
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{order.gigId?.title || 'Gig'}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>
                          {order.freelancerId?.name} · {order.packageName}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span className={`badge badge-${STATUS_COLOR[order.status] || 'secondary'}`}>{order.status?.replace(/_/g, ' ')}</span>
                      <span style={{ fontWeight: 600 }}>₹{order.price?.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </div>
      </div>
    </div>
  );
}
