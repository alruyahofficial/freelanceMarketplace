import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { userAPI } from '../../api';
import { Star, MapPin, Globe, Linkedin, Github, ExternalLink } from 'lucide-react';
import GigCard from '../../components/gig/GigCard';

export default function ProfilePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    userAPI.getProfile(id).then(r => { setData(r.data.data); setIsLoading(false); });
  }, [id]);

  if (isLoading) return <div className="page"><div className="container" style={{ textAlign: 'center' }}><div className="spinner" style={{ width: 40, height: 40, margin: '80px auto' }} /></div></div>;
  if (!data) return <div className="page"><div className="container"><p>User not found.</p></div></div>;

  const { user, gigs, reviews } = data;

  return (
    <div className="page fade-in">
      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 32, alignItems: 'start' }}>
          {/* Profile Card */}
          <div className="card" style={{ position: 'sticky', top: 88 }}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              {user.avatar
                ? <img src={user.avatar} alt={user.name} className="avatar avatar-xl" style={{ margin: '0 auto 12px' }} />
                : <div className="avatar avatar-xl avatar-placeholder" style={{ margin: '0 auto 12px', fontSize: '2rem' }}>{user.name?.[0]}</div>
              }
              <h2 style={{ fontSize: '1.25rem' }}>{user.name}</h2>
              {user.college && <p style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}><MapPin size={13} /> {user.college}</p>}
              <div className="stars" style={{ justifyContent: 'center', marginTop: 8 }}>
                <Star size={16} fill="currentColor" />
                <span style={{ color: 'var(--color-text)', fontWeight: 700 }}>{user.rating?.avg?.toFixed(1) || '0.0'}</span>
                <span style={{ color: 'var(--color-text-muted)' }}>({user.rating?.count || 0} reviews)</span>
              </div>
            </div>

            {user.bio && <p style={{ fontSize: '0.875rem', marginBottom: 16 }}>{user.bio}</p>}

            {user.skills?.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ fontSize: '0.875rem', marginBottom: 8 }}>Skills</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {user.skills.map(s => <span key={s} className="badge badge-secondary">{s}</span>)}
                </div>
              </div>
            )}

            {user.socialLinks && (
              <div style={{ display: 'flex', gap: 10 }}>
                {user.socialLinks.linkedin && <a href={user.socialLinks.linkedin} target="_blank" rel="noopener" className="btn btn-ghost btn-sm"><Linkedin size={16} /></a>}
                {user.socialLinks.github && <a href={user.socialLinks.github} target="_blank" rel="noopener" className="btn btn-ghost btn-sm"><Github size={16} /></a>}
                {user.socialLinks.website && <a href={user.socialLinks.website} target="_blank" rel="noopener" className="btn btn-ghost btn-sm"><Globe size={16} /></a>}
              </div>
            )}
          </div>

          {/* Right: Gigs, Portfolio, Reviews */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {gigs?.length > 0 && (
              <div>
                <h2 style={{ marginBottom: 16 }}>Active Gigs</h2>
                <div className="gig-grid">{gigs.map(g => <GigCard key={g._id} gig={{ ...g, freelancerId: user }} />)}</div>
              </div>
            )}

            {user.portfolio?.length > 0 && (
              <div>
                <h2 style={{ marginBottom: 16 }}>Portfolio</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                  {user.portfolio.map(item => (
                    <div key={item._id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                      {item.imageUrl && <img src={item.imageUrl} alt={item.title} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />}
                      <div style={{ padding: 14 }}>
                        <h3 style={{ fontSize: '0.95rem', marginBottom: 4 }}>{item.title}</h3>
                        {item.description && <p style={{ fontSize: '0.8rem' }}>{item.description}</p>}
                        {item.link && <a href={item.link} target="_blank" rel="noopener" className="btn btn-ghost btn-sm" style={{ marginTop: 8, padding: '4px 0' }}><ExternalLink size={13} /> View</a>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {reviews?.length > 0 && (
              <div>
                <h2 style={{ marginBottom: 16 }}>Reviews</h2>
                {reviews.map(r => (
                  <div key={r._id} className="card" style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                      <div className="avatar avatar-sm avatar-placeholder">{r.reviewerId?.name?.[0]}</div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.reviewerId?.name}</div>
                        <div className="stars"><Star size={12} fill="currentColor" /><span style={{ fontSize: '0.8rem' }}>{r.rating}/5</span></div>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.875rem' }}>{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
