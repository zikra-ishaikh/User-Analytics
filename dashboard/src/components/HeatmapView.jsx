import React, { useState, useEffect } from 'react';

export default function HeatmapView({ apiUrl }) {
  const [availablePages, setAvailablePages] = useState([]);
  const [selectedPage, setSelectedPage] = useState('');
  const [clicks, setClicks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('relative'); // 'relative' or 'absolute'

  // Fetch available pages on mount
  useEffect(() => {
    fetchHeatmapData();
  }, []);

  // Fetch clicks when selected page changes
  useEffect(() => {
    if (!selectedPage) {
      setClicks([]);
      return;
    }

    setLoading(true);
    fetch(`${apiUrl}/api/heatmap?url=${encodeURIComponent(selectedPage)}`)
      .then(res => res.json())
      .then(data => {
        setClicks(data.clicks || []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching heatmap clicks:', err);
        setLoading(false);
      });
  }, [selectedPage, apiUrl]);

  const fetchHeatmapData = () => {
    fetch(`${apiUrl}/api/heatmap`)
      .then(res => res.json())
      .then(data => {
        setAvailablePages(data.availablePages || []);
        if (data.availablePages && data.availablePages.length > 0 && !selectedPage) {
          setSelectedPage(data.availablePages[0]);
        }
      })
      .catch(err => {
        console.error('Error fetching pages list:', err);
      });
  };

  // Detect which sub-page of the demo is active based on the URL hash
  const getActiveTab = () => {
    if (!selectedPage) return 'home';
    if (selectedPage.includes('#products')) return 'products';
    if (selectedPage.includes('#contact')) return 'contact';
    return 'home';
  };

  const activeTab = getActiveTab();

  return (
    <div className="heatmap-layout">
      {/* Sidebar Controls */}
      <div className="heatmap-controls glass-panel">
        <div className="form-select-group">
          <label htmlFor="page-select">Select Page URL</label>
          <select
            id="page-select"
            className="select-dropdown"
            value={selectedPage}
            onChange={(e) => setSelectedPage(e.target.value)}
          >
            {availablePages.length === 0 ? (
              <option value="">No tracked page clicks</option>
            ) : (
              availablePages.map(page => (
                <option key={page} value={page}>
                  {page.split('/').pop() || page}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="form-select-group">
          <label>Scaling Mode</label>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
            <button
              className={`tab-btn ${viewMode === 'relative' ? 'active' : ''}`}
              style={{ flex: 1, padding: '0.4rem', fontSize: '0.8rem' }}
              onClick={() => setViewMode('relative')}
            >
              Responsive %
            </button>
            <button
              className={`tab-btn ${viewMode === 'absolute' ? 'active' : ''}`}
              style={{ flex: 1, padding: '0.4rem', fontSize: '0.8rem' }}
              onClick={() => setViewMode('absolute')}
            >
              Absolute px
            </button>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Total tracked clicks on this page: <strong style={{ color: 'var(--accent-color)' }}>{clicks.length}</strong>
        </div>

        <button 
          className="tab-btn" 
          onClick={fetchHeatmapData}
          style={{ width: '100%', padding: '0.6rem', border: '1px solid var(--panel-border)', marginTop: '0.5rem' }}
        >
          Refresh List
        </button>

        {/* Legend */}
        <div className="heatmap-legend">
          <div className="legend-title">Heatmap Intensity</div>
          <div className="legend-item">
            <div className="legend-dot" style={{ background: 'var(--accent-color)', boxShadow: '0 0 8px var(--accent-color)' }}></div>
            <span>Click Hotspot (Click coordinates mapping)</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.4', marginTop: '0.5rem' }}>
            {viewMode === 'relative' 
              ? 'Positions are scaled relative to the user\'s viewport width & height at click time to align accurately on our template.'
              : 'Positions use absolute pixel positions directly from page offset.'}
          </p>
        </div>
      </div>

      {/* Simulated Browser Webpage with Heat dots overlaid */}
      <div className="heatmap-display glass-panel" style={{ flexDirection: 'column' }}>
        <div className="mock-browser-chrome">
          <div style={{ display: 'flex', gap: '5px' }}>
            <div className="browser-dot" style={{ background: '#f87171' }}></div>
            <div className="browser-dot" style={{ background: '#fbbf24' }}></div>
            <div className="browser-dot" style={{ background: '#34d399' }}></div>
          </div>
          <div className="browser-url-bar">
            {selectedPage || 'http://localhost:5000/demo/index.html'}
          </div>
        </div>

        <div className="canvas-container">
          {loading ? (
            <div className="empty-placeholder">
              <div className="pulse-circle"></div>
              <p>Loading clicks for heatmap...</p>
            </div>
          ) : !selectedPage ? (
            <div className="empty-placeholder">
              <div className="pulse-circle"></div>
              <h3 style={{ margin: '1rem 0 0.5rem 0', color: 'var(--text-primary)' }}>No Clicks Recorded</h3>
              <p>Please launch the demo page, click some buttons, and then refresh this dashboard.</p>
            </div>
          ) : (
            <div className="simulated-page">
              {/* Overlaid Click Hotspots */}
              <div className="heatmap-overlay">
                {clicks.map((click, idx) => {
                  if (!click.clickData) return null;
                  const { pageX, pageY, windowWidth, windowHeight } = click.clickData;
                  
                  let left = 0;
                  let top = 0;

                  if (viewMode === 'relative' && windowWidth && windowHeight) {
                    // Scale coordinates to our 1000px wide, 800px high mock page
                    left = (pageX / windowWidth) * 1000;
                    top = (pageY / windowHeight) * 800;
                  } else {
                    // Absolute positioning
                    left = pageX;
                    top = pageY;
                  }

                  // Skip rendering if out of logical bounds
                  if (left < 0 || left > 1020 || top < 0 || top > 850) return null;

                  return (
                    <div
                      key={click._id || idx}
                      className="heat-dot"
                      style={{
                        left: `${left}px`,
                        top: `${top}px`
                      }}
                      title={`Session: ${click.sessionId.substring(0, 8)}... | x: ${pageX}, y: ${pageY}`}
                    />
                  );
                })}
              </div>

              {/* Simulated Layout - Header */}
              <div className="mock-header">
                <div className="mock-logo">CausalStore</div>
                <div className="mock-nav">
                  <span style={{ color: activeTab === 'home' ? '#6366f1' : '#0f172a' }}>Home</span>
                  <span style={{ color: activeTab === 'products' ? '#6366f1' : '#0f172a' }}>Products</span>
                  <span style={{ color: activeTab === 'contact' ? '#6366f1' : '#0f172a' }}>Contact Us</span>
                </div>
              </div>

              {/* Simulated Layout - Body content mapping current tab */}
              {activeTab === 'home' && (
                <div>
                  <div className="mock-hero">
                    <h1>Smart Analytics Testing Playground</h1>
                    <p>Interact with this page to generate page views, button clicks, and custom coordinates.</p>
                    <div className="mock-hero-btn">Explore Products</div>
                    <div className="mock-hero-btn" style={{ background: 'transparent', border: '2px solid #6366f1', color: '#6366f1', marginLeft: '10px' }}>Claim Offer</div>
                  </div>
                  <div className="mock-grid">
                    <div className="mock-card">
                      <div className="mock-card-title">Real-time Tracking</div>
                      <div className="mock-card-btn">Subscribe</div>
                    </div>
                    <div className="mock-card">
                      <div className="mock-card-title">Interactive Elements</div>
                      <div className="mock-card-btn">Rate 5 Stars ⭐</div>
                    </div>
                    <div className="mock-card">
                      <div className="mock-card-title">Dashboard Heatmap</div>
                      <div className="mock-card-btn" style={{ background: 'transparent', border: '1px solid #6366f1', color: '#6366f1' }}>Get Support</div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'products' && (
                <div style={{ padding: '1.5rem' }}>
                  <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Our Products</h2>
                  <div className="mock-grid" style={{ padding: 0 }}>
                    <div className="mock-card">
                      <div className="mock-card-img"></div>
                      <div className="mock-card-title">Wireless Headphones</div>
                      <div style={{ display: 'flex', gap: '5px', width: '100%' }}>
                        <div className="mock-card-btn" style={{ flex: 1, fontSize: '0.65rem' }}>Add to Cart</div>
                        <div className="mock-card-btn" style={{ flex: 1, fontSize: '0.65rem', background: '#e2e8f0', color: '#475569' }}>Quick View</div>
                      </div>
                    </div>
                    <div className="mock-card">
                      <div className="mock-card-img"></div>
                      <div className="mock-card-title">Minimalist Watch</div>
                      <div style={{ display: 'flex', gap: '5px', width: '100%' }}>
                        <div className="mock-card-btn" style={{ flex: 1, fontSize: '0.65rem' }}>Add to Cart</div>
                        <div className="mock-card-btn" style={{ flex: 1, fontSize: '0.65rem', background: '#e2e8f0', color: '#475569' }}>Quick View</div>
                      </div>
                    </div>
                    <div className="mock-card">
                      <div className="mock-card-img"></div>
                      <div className="mock-card-title">Retro Sunglasses</div>
                      <div style={{ display: 'flex', gap: '5px', width: '100%' }}>
                        <div className="mock-card-btn" style={{ flex: 1, fontSize: '0.65rem' }}>Add to Cart</div>
                        <div className="mock-card-btn" style={{ flex: 1, fontSize: '0.65rem', background: '#e2e8f0', color: '#475569' }}>Quick View</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'contact' && (
                <div style={{ padding: '2rem 5rem' }}>
                  <h2 style={{ fontSize: '1.2rem', textAlign: 'center', marginBottom: '1rem' }}>Get in Touch</h2>
                  <div style={{ background: 'white', border: '1px solid #e2e8f0', padding: '1.5rem', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ height: '24px', background: '#f1f5f9', borderRadius: '4px' }}></div>
                    <div style={{ height: '24px', background: '#f1f5f9', borderRadius: '4px' }}></div>
                    <div style={{ height: '50px', background: '#f1f5f9', borderRadius: '4px' }}></div>
                    <div className="mock-card-btn" style={{ margin: 0, padding: '0.5rem', textAlign: 'center' }}>Send Message</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
