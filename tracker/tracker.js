(function () {
  // Config: Detect API URL from script attribute, default to localhost:5000
  const currentScript = document.currentScript;
  const apiUrl = (currentScript && currentScript.getAttribute('data-api-url')) || 'http://localhost:5000';

  // Helper: Generate a unique Session ID (UUID-like)
  function generateUUID() {
    return 'session-' + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // Get or Create Session ID
  let sessionId = localStorage.getItem('causal_session_id');
  if (!sessionId) {
    sessionId = generateUUID();
    localStorage.setItem('causal_session_id', sessionId);
  }

  // Helper: Send event data to backend
  function sendEvent(eventType, additionalData = {}) {
    const eventData = {
      sessionId: sessionId,
      eventType: eventType,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      ...additionalData
    };

    fetch(`${apiUrl}/api/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(eventData),
      keepalive: true // Ensure request survives page navigation
    }).catch(err => {
      console.warn('Analytics Tracker: Failed to send event', err);
    });
  }

  // 1. Page View Tracking
  let lastUrl = window.location.href;
  function trackPageView() {
    sendEvent('page_view');
  }

  // Track initial page view
  if (document.readyState === 'complete') {
    trackPageView();
  } else {
    window.addEventListener('load', trackPageView);
  }

  // Track SPA navigation (History API overrides)
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function (...args) {
    originalPushState.apply(this, args);
    handleUrlChange();
  };

  history.replaceState = function (...args) {
    originalReplaceState.apply(this, args);
    handleUrlChange();
  };

  window.addEventListener('popstate', handleUrlChange);
  window.addEventListener('hashchange', handleUrlChange);

  function handleUrlChange() {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      trackPageView();
    }
  }

  // 2. Click Tracking
  document.addEventListener('click', function (e) {
    // Determine click target details
    const target = e.target;
    let targetText = '';
    if (target) {
      targetText = (target.innerText || target.value || '').trim().substring(0, 30);
      if (!targetText && target.tagName === 'IMG') {
        targetText = target.alt || 'Image';
      }
    }

    const clickData = {
      clickData: {
        clientX: e.clientX,
        clientY: e.clientY,
        pageX: e.pageX,
        pageY: e.pageY,
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight,
        elementTagName: target ? target.tagName : 'UNKNOWN',
        elementId: target ? target.id : '',
        elementClass: target ? target.className : '',
        elementText: targetText
      }
    };

    sendEvent('click', clickData);
  }, true); // Capture phase to ensure clicks are caught even if propagation is stopped

  console.log('Analytics Tracker: Active. Session ID = ' + sessionId);
})();
