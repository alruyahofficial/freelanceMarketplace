import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchGigs, setFilters } from '../../store/slices/gigSlice';
import GigCard from '../../components/gig/GigCard';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import './GigListPage.css';

const CATEGORIES = [
  { label: 'All', value: '' },
  { label: 'Web Dev', value: 'web-development' },
  { label: 'Mobile', value: 'mobile-development' },
  { label: 'UI/UX', value: 'ui-ux-design' },
  { label: 'Design', value: 'graphic-design' },
  { label: 'Writing', value: 'content-writing' },
  { label: 'Marketing', value: 'digital-marketing' },
  { label: 'Video', value: 'video-editing' },
  { label: 'Data', value: 'data-science' },
];

export default function GigListPage() {
  const dispatch = useDispatch();
  const { list: gigs, isLoading, meta } = useSelector(s => s.gigs);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchGigs({ search, category, sort, minPrice, maxPrice, page, limit: 12 }));
  }, [search, category, sort, minPrice, maxPrice, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    dispatch(fetchGigs({ search, category, sort, minPrice, maxPrice, page: 1, limit: 12 }));
  };

  return (
    <div className="page">
      <div className="container">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="gig-search-bar">
          <div className="gig-search-input">
            <Search size={18} className="search-icon" />
            <input
              id="gig-search"
              type="text" placeholder="Search for any service..." value={search}
              onChange={e => setSearch(e.target.value)} className="form-input"
              style={{ paddingLeft: '42px', border: 'none', background: 'none', width: '100%' }}
            />
          </div>
          <button id="gig-search-btn" type="submit" className="btn btn-primary">Search</button>
        </form>

        {/* Category Tabs */}
        <div className="category-tabs">
          {CATEGORIES.map(cat => (
            <button key={cat.value}
              className={`category-tab ${category === cat.value ? 'active' : ''}`}
              onClick={() => { setCategory(cat.value); setPage(1); }}
            >{cat.label}</button>
          ))}
        </div>

        <div className="gig-layout">
          {/* Filters Sidebar */}
          <aside className="filters-panel card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <SlidersHorizontal size={18} /> <h3 style={{ fontSize: '1rem' }}>Filters</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Sort By</label>
              <select className="form-input form-select" value={sort} onChange={e => setSort(e.target.value)}>
                <option value="newest">Newest First</option>
                <option value="rating">Best Rated</option>
                <option value="orders">Most Orders</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Min Price (₹)</label>
              <input type="number" className="form-input" placeholder="0" value={minPrice} onChange={e => setMinPrice(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Max Price (₹)</label>
              <input type="number" className="form-input" placeholder="50000" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
            </div>
            <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={() => { setMinPrice(''); setMaxPrice(''); setSort('newest'); }}>
              <X size={14} /> Clear Filters
            </button>
          </aside>

          {/* Gig Grid */}
          <div className="gig-list-area">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                {meta.total} gig{meta.total !== 1 ? 's' : ''} found
              </p>
            </div>

            {isLoading ? (
              <div className="gig-grid">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 280, borderRadius: 'var(--radius-lg)' }} />
                ))}
              </div>
            ) : gigs.length === 0 ? (
              <div className="empty-state">
                <h3>No gigs found</h3>
                <p>Try different search terms or remove some filters.</p>
              </div>
            ) : (
              <div className="gig-grid">
                {gigs.map(gig => <GigCard key={gig._id} gig={gig} />)}
              </div>
            )}

            {/* Pagination */}
            {meta.pages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
                {Array.from({ length: meta.pages }, (_, i) => (
                  <button key={i + 1} className={`btn btn-sm ${page === i + 1 ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setPage(i + 1)}>
                    {i + 1}
                  </button>
                ))}
                <button className="btn btn-secondary btn-sm" disabled={page === meta.pages} onClick={() => setPage(p => p + 1)}>Next →</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
