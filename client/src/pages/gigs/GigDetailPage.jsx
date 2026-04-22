import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchGigById } from '../../store/slices/gigSlice';
import { orderAPI, paymentAPI } from '../../api';
import { Star, Clock, RefreshCw, CheckCircle, Package, Heart, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import './GigDetailPage.css';

export default function GigDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: gig, isLoading } = useSelector(s => s.gigs);
  const { user, isAuthenticated } = useSelector(s => s.auth);
  const [selectedPkg, setSelectedPkg] = useState(0);
  const [imgIdx, setImgIdx] = useState(0);
  const [ordering, setOrdering] = useState(false);

  useEffect(() => { dispatch(fetchGigById(id)); }, [id]);

  const handleOrder = async () => {
    if (!isAuthenticated) return navigate('/login');
    if (user?.role !== 'client') return toast.error("Only clients can place orders.");
    try {
      setOrdering(true);
      const { data } = await orderAPI.create({ gigId: gig.gig._id, packageName: gig.gig.packages[selectedPkg].name });
      const order = data.data;
      // Init Razorpay
      const { data: razData } = await paymentAPI.createOrder(order._id);
      const rz = razData.data;

      const options = {
        key: rz.key,
        amount: rz.amount,
        currency: rz.currency,
        order_id: rz.razorpayOrderId,
        name: 'StudentWork',
        description: gig.gig.title,
        handler: async (response) => {
          await paymentAPI.verify({ ...response, orderId: order._id });
          toast.success('Payment successful! Order is active.');
          navigate(`/orders/${order._id}`);
        },
        prefill: { name: user.name, email: user.email },
        theme: { color: '#6366f1' },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setOrdering(false);
    }
  };

  if (isLoading || !gig) return (
    <div className="page"><div className="container" style={{ textAlign: 'center', paddingTop: 80 }}>
      <div className="spinner" style={{ width: 40, height: 40, margin: '0 auto' }} />
    </div></div>
  );

  const { gig: g, reviews } = gig;
  const pkg = g.packages?.[selectedPkg];
  const freelancer = g.freelancerId;

  return (
    <div className="page fade-in">
      <div className="container">
        <div className="gig-detail-layout">
          {/* LEFT: Main Content */}
          <div className="gig-detail-main">
            <h1 style={{ fontSize: '1.6rem', marginBottom: 16 }}>{g.title}</h1>

            {/* Seller Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <Link to={`/profile/${freelancer._id}`}>
                {freelancer.avatar
                  ? <img src={freelancer.avatar} alt={freelancer.name} className="avatar avatar-md" />
                  : <div className="avatar avatar-md avatar-placeholder">{freelancer.name?.[0]}</div>}
              </Link>
              <div>
                <Link to={`/profile/${freelancer._id}`} style={{ fontWeight: 600 }}>{freelancer.name}</Link>
                <div className="stars" style={{ marginTop: 2 }}>
                  <Star size={14} fill="currentColor" />
                  <span style={{ color: 'var(--color-text)', fontWeight: 600 }}>{freelancer.rating?.avg?.toFixed(1)}</span>
                  <span style={{ color: 'var(--color-text-dim)' }}>({freelancer.rating?.count} reviews)</span>
                </div>
              </div>
              {freelancer.college && <span className="badge badge-secondary" style={{ marginLeft: 'auto' }}>{freelancer.college}</span>}
            </div>

            {/* Gallery */}
            {g.gallery?.length > 0 && (
              <div className="gig-gallery">
                <img src={g.gallery[imgIdx]} alt="Gallery" className="gallery-main" />
                {g.gallery.length > 1 && (
                  <div className="gallery-thumbs">
                    {g.gallery.map((img, i) => (
                      <img key={i} src={img} alt="" className={`gallery-thumb ${i === imgIdx ? 'active' : ''}`}
                        onClick={() => setImgIdx(i)} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            <div className="card" style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>About This Gig</h2>
              <p style={{ whiteSpace: 'pre-line' }}>{g.description}</p>
            </div>

            {/* Tags */}
            {g.tags?.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
                {g.tags.map(tag => <span key={tag} className="badge badge-secondary">#{tag}</span>)}
              </div>
            )}

            {/* Reviews */}
            <div className="card">
              <h2 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Reviews</h2>
              {reviews?.length === 0
                ? <p>No reviews yet. Be the first!</p>
                : reviews.map(r => (
                  <div key={r._id} style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: 16, marginBottom: 16 }}>
                    <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                      <div className="avatar avatar-sm avatar-placeholder">{r.reviewerId?.name?.[0]}</div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.reviewerId?.name}</div>
                        <div className="stars"><Star size={12} fill="currentColor" /><span style={{ fontSize: '0.8rem' }}>{r.rating}/5</span></div>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.9rem' }}>{r.comment}</p>
                  </div>
                ))
              }
            </div>
          </div>

          {/* RIGHT: Order Panel */}
          <aside className="order-panel card">
            {/* Package Tabs */}
            <div className="pkg-tabs">
              {g.packages.map((p, i) => (
                <button key={p.name} className={`pkg-tab ${i === selectedPkg ? 'active' : ''}`} onClick={() => setSelectedPkg(i)}>
                  {p.name.charAt(0).toUpperCase() + p.name.slice(1)}
                </button>
              ))}
            </div>

            {pkg && (
              <>
                <div className="pkg-price">₹{pkg.price?.toLocaleString()}</div>
                <p style={{ fontSize: '0.9rem', marginBottom: 16 }}>{pkg.description}</p>
                <div className="pkg-meta">
                  <div className="pkg-meta-item"><Clock size={16} /> {pkg.deliveryDays} days delivery</div>
                  <div className="pkg-meta-item"><RefreshCw size={16} /> {pkg.revisions} revision{pkg.revisions > 1 ? 's' : ''}</div>
                </div>
                {pkg.features?.map((f, i) => (
                  <div key={i} className="pkg-feature"><CheckCircle size={15} style={{ color: 'var(--color-success)' }} /> {f}</div>
                ))}

                <button id="order-btn" className="btn btn-primary" style={{ width: '100%', marginTop: 20 }}
                  onClick={handleOrder} disabled={ordering || user?._id === freelancer._id}>
                  {ordering ? <span className="spinner" style={{ width: 18, height: 18 }} /> : ordering ? '' : 'Continue (₹' + pkg.price?.toLocaleString() + ')'}
                  {!ordering && `Continue (₹${pkg.price?.toLocaleString()})`}
                </button>

                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }}><Heart size={16} /> Save</button>
                  <button className="btn btn-secondary" style={{ flex: 1 }}><Share2 size={16} /> Share</button>
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
