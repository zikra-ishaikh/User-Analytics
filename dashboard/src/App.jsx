import React, { useState, useEffect } from 'react';
import SessionsView from './components/SessionsView';
import HeatmapView from './components/HeatmapView';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [activeTab, setActiveTab] = useState('sessions');
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [serverStatus, setServerStatus] = useState({ online: false, database: 'unknown' });
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // Check backend server status
  const checkStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch(`${API_URL}/api/status`);
      const data = await res.json();
      setServerStatus({ online: true, database: data.database });
      if (data.database === 'connected') {
        fetchSessions();
      }
    } catch (err) {
      console.warn('Backend server is offline:', err);
      setServerStatus({ online: false, database: 'disconnected' });
    } finally {
      setLoadingStatus(false);
    }
  };

  // Fetch session list
  const fetchSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await fetch(`${API_URL}/api/sessions`);
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
        // Default select first session if none selected
        if (data.length > 0 && !selectedSessionId) {
          setSelectedSessionId(data[0].sessionId);
        }
      }
    } catch (err) {
      console.error('Error fetching sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  // Compute overall stats
  const totalSessions = sessions.length;
  const totalEvents = sessions.reduce((acc, curr) => acc + curr.totalEvents, 0);
  const totalClicks = sessions.reduce((acc, curr) => acc + curr.clicks, 0);
  const totalPageViews = sessions.reduce((acc, curr) => acc + curr.pageViews, 0);

  // If loading server status initially
  if (loadingStatus) {
    return (
      <div className="db-offline">
        <div className="pulse-circle"></div>
        <h3 style={{ marginTop: '1.5rem' }}>Verifying backend connection...</h3>
      </div>
    );
  }

  // If backend is offline or DB is disconnected
  if (!serverStatus.online || serverStatus.database !== 'connected') {
    return (
      <div className="db-offline glass-panel">
        <h2>⚠️ Service Setup Required</h2>
        {!serverStatus.online ? (
          <>
            <p>Could not connect to the Backend API at <code>{API_URL}</code>.</p>
            <p>Please make sure your Node.js backend server is running:</p>
            <code>cd backend
npm run dev</code>
          </>
        ) : (
          <>
            <p>The backend server is online, but it is **not connected to MongoDB**.</p>
            <p>To resolve this, please make sure MongoDB is running locally (default: port 27017) or specify a connection URI:</p>
            <code># Run local MongoDB with Docker
docker run -d --name mongo-analytics -p 27017:27017 mongo

# Or edit backend/.env with your MongoDB Atlas URI
MONGODB_URI=mongodb+srv://&lt;user&gt;:&lt;password&gt;@cluster.mongodb.net/analytics</code>
          </>
        )}
        <button 
          className="tab-btn active" 
          onClick={checkStatus}
          style={{ padding: '0.75rem 2rem', marginTop: '1.5rem', cursor: 'pointer' }}
        >
          Check Connectivity Again
        </button>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span className="brand-name">CausalFunnel Analytics</span>
        </div>
        <div className="nav-tabs">
          <button
            className={`tab-btn ${activeTab === 'sessions' ? 'active' : ''}`}
            onClick={() => setActiveTab('sessions')}
          >
            Sessions Timeline
          </button>
          <button
            className={`tab-btn ${activeTab === 'heatmap' ? 'active' : ''}`}
            onClick={() => setActiveTab('heatmap')}
          >
            Click Heatmap
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success-color)' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>MongoDB Connected</span>
        </div>
      </header>

      {/* Main Stats Row */}
      <section className="stats-row">
        <div className="stat-card glass-panel">
          <span className="stat-label">Total Sessions</span>
          <span className="stat-value">{totalSessions}</span>
          <span className="stat-meta">Active user instances</span>
        </div>
        <div className="stat-card glass-panel">
          <span className="stat-label">Captured Events</span>
          <span className="stat-value">{totalEvents}</span>
          <span className="stat-meta">Clicks + Page Views</span>
        </div>
        <div className="stat-card glass-panel">
          <span className="stat-label">Page Views</span>
          <span className="stat-value" style={{ color: 'var(--primary-color)' }}>{totalPageViews}</span>
          <span className="stat-meta">URL load transitions</span>
        </div>
        <div className="stat-card glass-panel">
          <span className="stat-label">User Clicks</span>
          <span className="stat-value" style={{ color: 'var(--accent-color)' }}>{totalClicks}</span>
          <span className="stat-meta">Click coordinate points</span>
        </div>
      </section>

      {/* Main Content Panels */}
      <main className="main-content">
        {activeTab === 'sessions' ? (
          <SessionsView
            sessions={sessions}
            selectedSessionId={selectedSessionId}
            onSelectSession={setSelectedSessionId}
            apiUrl={API_URL}
            onRefresh={fetchSessions}
          />
        ) : (
          <HeatmapView apiUrl={API_URL} />
        )}
      </main>
    </div>
  );
}

export default App;
