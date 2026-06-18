import React, { useState, useEffect } from 'react';

export default function SessionsView({ sessions, selectedSessionId, onSelectSession, apiUrl, onRefresh }) {
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  useEffect(() => {
    if (!selectedSessionId) {
      setEvents([]);
      return;
    }

    setLoadingEvents(true);
    fetch(`${apiUrl}/api/sessions/${selectedSessionId}/events`)
      .then(res => res.json())
      .then(data => {
        setEvents(data);
        setLoadingEvents(false);
      })
      .catch(err => {
        console.error('Error fetching session events:', err);
        setLoadingEvents(false);
      });
  }, [selectedSessionId, apiUrl]);

  // Helper: Format date
  const formatTime = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDate = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const formatDuration = (ms) => {
    if (ms < 1000) return `${ms}ms`;
    const sec = Math.floor(ms / 1000);
    if (sec < 60) return `${sec}s`;
    const min = Math.floor(sec / 60);
    const remSec = sec % 60;
    return `${min}m ${remSec}s`;
  };

  const getCleanUrlPath = (urlStr) => {
    try {
      const url = new URL(urlStr);
      return url.pathname + url.hash;
    } catch (e) {
      // If full URL failed, return short text
      const parts = urlStr.split('#');
      return parts.length > 1 ? '/' + parts[1] : urlStr;
    }
  };

  const selectedSession = sessions.find(s => s.sessionId === selectedSessionId);

  return (
    <div className="sessions-layout">
      {/* Sidebar List of Sessions */}
      <div className="sessions-sidebar glass-panel">
        <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Sessions ({sessions.length})</span>
          <button 
            className="tab-btn" 
            onClick={onRefresh}
            style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', border: '1px solid var(--panel-border)' }}
          >
            Refresh
          </button>
        </div>
        <div className="sessions-list">
          {sessions.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
              No sessions tracked yet
            </div>
          ) : (
            sessions.map(session => (
              <button
                key={session.sessionId}
                className={`session-card ${selectedSessionId === session.sessionId ? 'active' : ''}`}
                onClick={() => onSelectSession(session.sessionId)}
              >
                <div className="session-card-header">
                  <span className="session-card-id">
                    {session.sessionId.substring(8, 16)}...
                  </span>
                  <span className="session-badge">
                    {session.totalEvents} {session.totalEvents === 1 ? 'event' : 'events'}
                  </span>
                </div>
                <div className="session-card-body">
                  <div style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    Landing: <span style={{ color: 'var(--text-primary)' }}>{getCleanUrlPath(session.landingPage)}</span>
                  </div>
                  <div className="session-card-time">
                    <span>{formatDate(session.startTime)} {formatTime(session.startTime)}</span>
                    <span style={{ fontWeight: 600 }}>{formatDuration(session.durationMs)}</span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Timeline Journey details */}
      <div className="session-details glass-panel">
        {selectedSessionId && selectedSession ? (
          <>
            <div className="details-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                  Session Journey Details
                </h3>
                <code style={{ fontSize: '0.75rem', color: 'var(--primary-color)' }}>
                  {selectedSession.sessionId}
                </code>
              </div>
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem' }}>
                <div>Views: <strong style={{ color: 'var(--primary-color)' }}>{selectedSession.pageViews}</strong></div>
                <div>Clicks: <strong style={{ color: 'var(--accent-color)' }}>{selectedSession.clicks}</strong></div>
                <div>Duration: <strong>{formatDuration(selectedSession.durationMs)}</strong></div>
              </div>
            </div>

            <div className="details-content">
              {loadingEvents ? (
                <div className="empty-placeholder">
                  <div className="pulse-circle"></div>
                  <p>Loading journey timeline...</p>
                </div>
              ) : (
                <div className="timeline">
                  {events.map((event, index) => {
                    const isClick = event.eventType === 'click';
                    return (
                      <div key={event._id || index} className="timeline-item">
                        <div className={`timeline-dot ${event.eventType}`}></div>
                        <div className="timeline-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div className="timeline-title">
                              <span className={`timeline-tag ${event.eventType}`}>
                                {event.eventType.replace('_', ' ')}
                              </span>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                                {getCleanUrlPath(event.url)}
                              </span>
                            </div>
                            <span className="timeline-time">
                              {formatTime(event.timestamp)}
                            </span>
                          </div>

                          {isClick && event.clickData && (
                            <div className="timeline-desc">
                              <div>
                                Clicked <strong>{event.clickData.elementTagName.toLowerCase()}</strong>
                                {event.clickData.elementText && ` "${event.clickData.elementText}"`}
                                {event.clickData.elementId && ` (id: ${event.clickData.elementId})`}
                                {event.clickData.elementClass && ` (class: ${event.clickData.elementClass.split(' ')[0]})`}
                              </div>
                              <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                Coordinates: pageX={event.clickData.pageX}px, pageY={event.clickData.pageY}px | Window: {event.clickData.windowWidth}x{event.clickData.windowHeight}
                              </div>
                            </div>
                          )}

                          {!isClick && (
                            <div className="timeline-desc" style={{ color: 'var(--text-secondary)' }}>
                              Page loaded and script initialized.
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="empty-placeholder">
            <div className="pulse-circle"></div>
            <h3 style={{ margin: '1rem 0 0.5rem 0', color: 'var(--text-primary)' }}>No Session Selected</h3>
            <p>Choose a session from the sidebar to inspect the step-by-step user journey timeline.</p>
          </div>
        )}
      </div>
    </div>
  );
}
