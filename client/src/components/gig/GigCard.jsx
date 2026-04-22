import { Link } from 'react-router-dom';
import { Star, Clock, RefreshCw } from 'lucide-react';
import './GigCard.css';

const GigCard = ({ gig }) => {
  const pkg = gig.packages?.[0];
  const freelancer = gig.freelancerId;

  return (
    <Link to={`/gigs/${gig._id}`} className="gig-card card card-hover fade-in">
      {/* Thumbnail */}
      <div className="gig-thumbnail">
        {gig.gallery?.[0]
          ? <img src={gig.gallery[0]} alt={gig.title} />
          : <div className="gig-thumbnail-placeholder">
              <span style={{ fontSize: '2rem' }}>🎨</span>
            </div>
        }
        <span className="gig-category-badge badge badge-primary">{gig.category?.replace(/-/g, ' ')}</span>
      </div>

      {/* Freelancer */}
      <div className="gig-freelancer">
        {freelancer?.avatar
          ? <img src={freelancer.avatar} alt={freelancer.name} className="avatar avatar-sm" />
          : <div className="avatar avatar-sm avatar-placeholder">{freelancer?.name?.[0]?.toUpperCase()}</div>
        }
        <div>
          <span className="gig-freelancer-name">{freelancer?.name}</span>
          <div className="stars" style={{ fontSize: '0.75rem' }}>
            <Star size={12} fill="currentColor" />
            <span style={{ color: 'var(--color-text)' }}>{freelancer?.rating?.avg?.toFixed(1) || '0.0'}</span>
            <span style={{ color: 'var(--color-text-dim)' }}>({freelancer?.rating?.count || 0})</span>
          </div>
        </div>
      </div>

      {/* Title */}
      <h3 className="gig-title">{gig.title}</h3>

      {/* Meta */}
      <div className="gig-meta">
        <span className="gig-meta-item"><Clock size={13} /> {pkg?.deliveryDays}d</span>
        <span className="gig-meta-item"><RefreshCw size={13} /> {pkg?.revisions} rev</span>
      </div>

      {/* Price */}
      <div className="gig-footer">
        <span className="gig-starting">Starting at</span>
        <span className="gig-price">₹{pkg?.price?.toLocaleString()}</span>
      </div>
    </Link>
  );
};

export default GigCard;
