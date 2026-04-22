import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOrderById } from '../../store/slices/orderSlice';
import { orderAPI } from '../../api';
import toast from 'react-hot-toast';
import { CheckCircle, RefreshCw, AlertTriangle, Upload, Clock, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import './OrderDetailPage.css';

const STATUS_STEPS = ['pending_payment', 'active', 'delivered', 'completed'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { currentOrder: order, isLoading } = useSelector(s => s.orders);
  const { user } = useSelector(s => s.auth);
  const [files, setFiles] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { dispatch(fetchOrderById(id)); }, [id]);

  const isClient = order?.clientId?._id === user?._id;
  const isFreelancer = order?.freelancerId?._id === user?._id;

  const doAction = async (fn, successMsg) => {
    setLoading(true);
    try { await fn(); toast.success(successMsg); dispatch(fetchOrderById(id)); }
    catch (e) { toast.error(e.response?.data?.message || 'Action failed'); }
    finally { setLoading(false); }
  };

  const handleDeliver = async () => {
    const fd = new FormData();
    files.forEach(f => fd.append('files', f));
    if (message) fd.append('message', message);
    await doAction(() => orderAPI.deliver(id, fd), 'Delivery submitted!');
    setFiles([]); setMessage('');
  };

  if (isLoading || !order) return (
    <div className="page"><div className="container" style={{ textAlign: 'center', paddingTop: 80 }}>
      <div className="spinner" style={{ width: 40, height: 40, margin: '0 auto' }} />
    </div></div>
  );

  const other = isClient ? order.freelancerId : order.clientId;
  const currentStep = STATUS_STEPS.indexOf(order.status);

  return (
    <div className="page fade-in">
      <div className="container">
        <div className="order-detail-layout">
          {/* MAIN */}
          <div className="order-main">
            {/* Progress Steps */}
            <div className="card order-progress">
              <div className="progress-steps">
                {STATUS_STEPS.map((step, i) => (
                  <div key={step} className={`progress-step ${i <= currentStep ? 'done' : ''} ${i === currentStep ? 'current' : ''}`}>
                    <div className="step-dot">{i < currentStep ? <CheckCircle size={14} /> : i + 1}</div>
                    <div className="step-label">{step.replace(/_/g, ' ')}</div>
                    {i < STATUS_STEPS.length - 1 && <div className="step-line" />}
                  </div>
                ))}
              </div>
            </div>

            {/* Order Info */}
            <div className="card">
              <h2 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Order Details</h2>
              <div className="order-info-grid">
                <div><span className="info-label">Gig</span><span className="info-val">{order.gigId?.title}</span></div>
                <div><span className="info-label">Package</span><span className="info-val badge badge-primary">{order.packageName}</span></div>
                <div><span className="info-label">Price</span><span className="info-val">₹{order.price?.toLocaleString()}</span></div>
                <div><span className="info-label">Due Date</span><span className="info-val">{order.dueDate ? format(new Date(order.dueDate), 'MMM dd, yyyy') : 'N/A'}</span></div>
                <div><span className="info-label">Status</span><span className="info-val badge badge-secondary">{order.status?.replace(/_/g, ' ')}</span></div>
                <div><span className="info-label">Revisions</span><span className="info-val">{order.revisionCount}/{order.maxRevisions}</span></div>
              </div>
            </div>

            {/* Requirements */}
            {order.requirements && (
              <div className="card">
                <h3 style={{ fontSize: '1rem', marginBottom: 8 }}>Requirements</h3>
                <p style={{ fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{order.requirements}</p>
              </div>
            )}

            {/* Delivery Files */}
            {order.deliveryFiles?.length > 0 && (
              <div className="card">
                <h3 style={{ fontSize: '1rem', marginBottom: 12 }}>Delivery Files</h3>
                {order.deliveryFiles.map((url, i) => (
                  <a key={i} href={url} target="_blank" rel="noopener" className="delivery-file-link">
                    📎 Delivery File {i + 1}
                  </a>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="card order-actions">
              {/* Freelancer: Deliver */}
              {isFreelancer && ['active', 'revision'].includes(order.status) && (
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: 12 }}>Submit Delivery</h3>
                  <input type="file" multiple onChange={e => setFiles(Array.from(e.target.files))} style={{ marginBottom: 12 }} />
                  <textarea className="form-input form-textarea" placeholder="Add a message to your delivery..." value={message} onChange={e => setMessage(e.target.value)} style={{ marginBottom: 12 }} />
                  <button className="btn btn-primary" onClick={handleDeliver} disabled={loading}>
                    <Upload size={16} /> {loading ? 'Submitting...' : 'Submit Delivery'}
                  </button>
                </div>
              )}

              {/* Client: Accept or Revision */}
              {isClient && order.status === 'delivered' && (
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={() => doAction(() => orderAPI.accept(id), 'Delivery accepted! Payment released.')} disabled={loading}>
                    <CheckCircle size={16} /> Accept Delivery
                  </button>
                  {order.revisionCount < order.maxRevisions && (
                    <button className="btn btn-secondary" onClick={() => {
                      const reason = prompt('Describe what changes you need:');
                      if (reason) doAction(() => orderAPI.revision(id, reason), 'Revision requested.');
                    }} disabled={loading}>
                      <RefreshCw size={16} /> Request Revision
                    </button>
                  )}
                </div>
              )}

              {/* Cancel */}
              {!['completed', 'cancelled', 'disputed'].includes(order.status) && (
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }}
                  onClick={() => {
                    const reason = prompt('Reason for cancellation:');
                    if (reason) doAction(() => orderAPI.cancel(id, reason), 'Order cancelled.');
                  }} disabled={loading}>
                  <AlertTriangle size={14} /> Cancel Order
                </button>
              )}
            </div>

            {/* Timeline */}
            <div className="card">
              <h3 style={{ fontSize: '1rem', marginBottom: 16 }}>Activity Timeline</h3>
              <div className="timeline">
                {order.timeline?.slice().reverse().map((event, i) => (
                  <div key={i} className="timeline-event">
                    <div className="timeline-dot" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', textTransform: 'capitalize' }}>{event.status?.replace(/_/g, ' ')}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>{event.message}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', marginTop: 2 }}>
                        {format(new Date(event.timestamp), 'MMM dd, HH:mm')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SIDEBAR */}
          <aside className="order-sidebar">
            <div className="card">
              <h3 style={{ fontSize: '0.95rem', marginBottom: 12 }}>{isClient ? 'Freelancer' : 'Client'}</h3>
              <div style={{ display: 'flex', align: 'center', gap: 12 }}>
                {other?.avatar
                  ? <img src={other.avatar} alt="" className="avatar avatar-md" />
                  : <div className="avatar avatar-md avatar-placeholder">{other?.name?.[0]}</div>
                }
                <div>
                  <div style={{ fontWeight: 600 }}>{other?.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>{other?.email}</div>
                </div>
              </div>
              {order.conversationId && (
                <Link to={`/messages?conv=${order.conversationId}`} className="btn btn-secondary" style={{ width: '100%', marginTop: 16 }}>
                  <MessageSquare size={16} /> Message
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
