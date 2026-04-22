import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gigAPI } from '../../api';
import toast from 'react-hot-toast';
import { PlusCircle, Trash2 } from 'lucide-react';

const CATEGORIES = [
  { label: 'Web Development', value: 'web-development' },
  { label: 'Mobile Development', value: 'mobile-development' },
  { label: 'UI/UX Design', value: 'ui-ux-design' },
  { label: 'Graphic Design', value: 'graphic-design' },
  { label: 'Content Writing', value: 'content-writing' },
  { label: 'Digital Marketing', value: 'digital-marketing' },
  { label: 'Video Editing', value: 'video-editing' },
  { label: 'Data Science', value: 'data-science' },
  { label: 'Photography', value: 'photography' },
  { label: 'Music & Audio', value: 'music-audio' },
  { label: 'Other', value: 'other' },
];

const DEFAULT_PACKAGE = { name: 'basic', description: '', price: '', deliveryDays: '', revisions: 1, features: [] };

export default function CreateGigPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', description: '', category: '', tags: '', requirements: '',
    packages: [
      { name: 'basic', description: '', price: '', deliveryDays: '', revisions: 1, features: [] },
    ],
  });
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const updatePkg = (i, field, val) => {
    const pkgs = [...form.packages];
    pkgs[i] = { ...pkgs[i], [field]: val };
    setForm({ ...form, packages: pkgs });
  };

  const addPackage = () => {
    const names = ['basic', 'standard', 'premium'];
    const existing = form.packages.map(p => p.name);
    const next = names.find(n => !existing.includes(n));
    if (!next) return toast.error('Max 3 packages allowed');
    setForm({ ...form, packages: [...form.packages, { ...DEFAULT_PACKAGE, name: next }] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) };
      const { data } = await gigAPI.create(payload);
      const gigId = data.data._id;

      if (galleryFiles.length > 0) {
        const fd = new FormData();
        galleryFiles.forEach(f => fd.append('images', f));
        await gigAPI.uploadGallery(gigId, fd);
      }

      toast.success('Gig created successfully!');
      navigate(`/gigs/${gigId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create gig');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page fade-in">
      <div className="container-sm">
        <h1 style={{ marginBottom: 8 }}>Create a New Gig</h1>
        <p style={{ marginBottom: 32 }}>Fill in the details below to publish your service</p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Basic Info */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontSize: '1.1rem' }}>Basic Information</h2>
            <div className="form-group">
              <label className="form-label">Gig Title *</label>
              <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="I will create a professional React website for you" required minLength={10} maxLength={100} />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-input form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required>
                <option value="">Select a category...</option>
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Description * (min 50 characters)</label>
              <textarea className="form-input form-textarea" value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Describe your service in detail..." required minLength={50} maxLength={3000}
                style={{ minHeight: 160 }} />
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>{form.description.length}/3000</span>
            </div>
            <div className="form-group">
              <label className="form-label">Tags (comma separated)</label>
              <input className="form-input" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })}
                placeholder="react, nodejs, api, fullstack" />
            </div>
            <div className="form-group">
              <label className="form-label">Requirements (what you need from the client)</label>
              <textarea className="form-input form-textarea" value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} placeholder="List what information/files you need from the client to start..." />
            </div>
          </div>

          {/* Packages */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.1rem' }}>Packages & Pricing</h2>
              {form.packages.length < 3 && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={addPackage}><PlusCircle size={14} /> Add Package</button>
              )}
            </div>
            {form.packages.map((pkg, i) => (
              <div key={pkg.name} style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius)', padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{pkg.name}</span>
                  {i > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, packages: form.packages.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Price (₹)</label>
                    <input className="form-input" type="number" min={1} value={pkg.price} onChange={e => updatePkg(i, 'price', +e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivery (days)</label>
                    <input className="form-input" type="number" min={1} value={pkg.deliveryDays} onChange={e => updatePkg(i, 'deliveryDays', +e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Revisions</label>
                    <input className="form-input" type="number" min={0} value={pkg.revisions} onChange={e => updatePkg(i, 'revisions', +e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input form-textarea" value={pkg.description} onChange={e => updatePkg(i, 'description', e.target.value)} placeholder="What's included in this package..." style={{ minHeight: 80 }} required />
                </div>
              </div>
            ))}
          </div>

          {/* Gallery */}
          <div className="card">
            <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Gallery Images</h2>
            <input type="file" accept="image/*" multiple onChange={e => setGalleryFiles(Array.from(e.target.files))} />
            {galleryFiles.length > 0 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                {galleryFiles.map((f, i) => (
                  <img key={i} src={URL.createObjectURL(f)} alt="" style={{ width: 80, height: 60, objectFit: 'cover', borderRadius: 6 }} />
                ))}
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? <span className="spinner" style={{ width: 20, height: 20 }} /> : '🚀 Publish Gig'}
          </button>
        </form>
      </div>
    </div>
  );
}
