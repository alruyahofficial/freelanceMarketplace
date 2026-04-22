import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { userAPI } from '../../api';
import { fetchMe } from '../../store/slices/authSlice';
import toast from 'react-hot-toast';
import { Save, Upload } from 'lucide-react';

const SKILLS_OPTIONS = ['React', 'Node.js', 'Python', 'UI/UX Design', 'Graphic Design', 'Content Writing', 'Digital Marketing', 'Flutter', 'Machine Learning', 'Video Editing'];

export default function EditProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const [form, setForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    college: user?.college || '',
    skills: user?.skills || [],
    socialLinks: user?.socialLinks || { linkedin: '', github: '', website: '' },
  });
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (avatarFile) {
        const fd = new FormData(); fd.append('avatar', avatarFile);
        await userAPI.uploadAvatar(fd);
      }
      await userAPI.updateProfile(form);
      await dispatch(fetchMe());
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  const toggleSkill = (skill) => {
    setForm(f => ({
      ...f,
      skills: f.skills.includes(skill) ? f.skills.filter(s => s !== skill) : [...f.skills, skill],
    }));
  };

  return (
    <div className="page fade-in">
      <div className="container-sm">
        <h1 style={{ marginBottom: 32 }}>Edit Profile</h1>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Avatar */}
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {(avatarFile ? URL.createObjectURL(avatarFile) : user?.avatar)
              ? <img src={avatarFile ? URL.createObjectURL(avatarFile) : user.avatar} className="avatar avatar-xl" alt="avatar" />
              : <div className="avatar avatar-xl avatar-placeholder" style={{ fontSize: '2rem' }}>{user?.name?.[0]}</div>
            }
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={16} /> Upload Photo
              <input type="file" accept="image/*" onChange={e => setAvatarFile(e.target.files[0])} style={{ display: 'none' }} />
            </label>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea className="form-input form-textarea" value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder="Tell clients about yourself..." maxLength={500} />
            </div>
            <div className="form-group">
              <label className="form-label">College / University</label>
              <input className="form-input" value={form.college} onChange={e => setForm({ ...form, college: e.target.value })} placeholder="e.g. IIT Delhi" />
            </div>
          </div>

          {user?.role === 'freelancer' && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', marginBottom: 12 }}>Skills</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SKILLS_OPTIONS.map(s => (
                  <button key={s} type="button"
                    className={`badge ${form.skills.includes(s) ? 'badge-primary' : 'badge-secondary'}`}
                    style={{ cursor: 'pointer', padding: '6px 12px' }}
                    onClick={() => toggleSkill(s)}
                  >{s}</button>
                ))}
              </div>
            </div>
          )}

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ fontSize: '1rem' }}>Social Links</h3>
            {['linkedin', 'github', 'website'].map(key => (
              <div key={key} className="form-group">
                <label className="form-label" style={{ textTransform: 'capitalize' }}>{key}</label>
                <input className="form-input" value={form.socialLinks[key]} onChange={e => setForm({ ...form, socialLinks: { ...form.socialLinks, [key]: e.target.value } })} placeholder={`https://${key}.com/...`} />
              </div>
            ))}
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Save size={16} /> {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
