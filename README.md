# User Analytics Tracking Application

This is a full-stack user interaction tracking and analytics application built as part of the hiring process for the Full Stack Engineer role at **CausalFunnel**.

It tracks user interactions (`page_view` and `click` events with coordinate mapping) on a website and displays them on a premium, interactive React-based dashboard featuring a session journey timeline and click heatmap overlays.

---

## 🔗 Live Deployments

- **Live Demo Page (with Tracker)**: [https://zikra-ishaikh.github.io/User-Analytics/demo/index.html](https://zikra-ishaikh.github.io/User-Analytics/demo/index.html)
- **Analytics Dashboard**: [https://user-analytics-puce.vercel.app](https://user-analytics-puce.vercel.app)
- **Hosted Backend API**: [https://user-analytics-h9q2.onrender.com](https://user-analytics-h9q2.onrender.com)

---

## 🚀 Setup & Execution Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [MongoDB](https://www.mongodb.com/) (Local server or Atlas URI) or [Docker Desktop](https://www.docker.com/products/docker-desktop/)

---

### Step 1: Start MongoDB

#### Option A: Running MongoDB locally via Docker (Recommended & zero-install)
Run the following command in your terminal to start a detached MongoDB instance:
```bash
docker run -d --name mongo-analytics -p 27017:27017 mongo
```

#### Option B: Using MongoDB Atlas (Cloud)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Get your connection string.
3. Configure the `.env` file in the `backend/` directory (see Step 2).

---

### Step 2: Configure & Start Backend Server

1. Open a terminal and navigate to the `backend/` directory.
2. The dependencies are already pre-installed. If running for the first time on a new machine:
   ```bash
   cd backend
   npm install
   ```
3. (Optional) Create a `.env` file in `backend/` if you want to override the port or MongoDB URI:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/analytics
   ```
4. Start the backend in development mode:
   ```bash
   npm run dev
   ```
   *The server runs at `http://localhost:5000`.*

---

### Step 3: Configure & Start Dashboard Frontend

1. Open a new terminal and navigate to the `dashboard/` directory.
2. The dependencies are already pre-installed. If running for the first time:
   ```bash
   cd dashboard
   npm install
   ```
3. Start the dashboard development server:
   ```bash
   npm run dev
   ```
   *The Vite development server will start, typically at `http://localhost:5173`.*

---

### Step 4: Open and Interact with the Demo Site

1. Open the [demo/index.html](demo/index.html) file in any web browser. You can:
   - Double-click `demo/index.html` to open it in Chrome/Firefox.
   - Use an extension like Live Server in VS Code to run it at `http://127.0.0.1:5500/demo/index.html`.
2. Interact with the demo page:
   - Click the navigation tabs (Home, Products, Contact Us) to trigger `page_view` events.
   - Click various CTA buttons ("Explore Products", "Claim Offer", "Rate 5 Stars", etc.) to trigger `click` events with page coordinates.
   - Fill in and submit the contact form.

---

### Step 5: View the Results on the Analytics Dashboard

1. Navigate to the dashboard UI in your browser (typically `http://localhost:5173`).
2. **Sessions View**:
   - Lists all tracked sessions with details (total events, landing page, date, duration).
   - Click a session card to view the chronological user journey timeline, displaying exactly which elements they clicked (e.g. tag names, IDs, text content) and coordinates.
3. **Heatmap View**:
   - Select a page URL from the dropdown.
   - Toggle between **Responsive %** (which scales the coordinates relative to the user's viewport width to align on a template layout) and **Absolute px** (representing absolute pixel layout).
   - See click hotspots overlaid in real-time as glowing red heat points.

---

## 🛠️ Tech Stack

### Client-Side (Tracker)
- **Vanilla JavaScript**: Pure lightweight tracking script hook (`tracker.js`) with zero external dependencies.
- Handles session creation/persistence in `localStorage`.
- Hooked into page navigation (monkey-patches SPA navigation methods like `pushState` / `replaceState` and listens to `popstate`/`hashchange` events) to track client-side views.

### Backend APIs
- **Node.js** + **Express.js**: Exposes APIs for collecting events and querying session analytics/heatmap coordinates.
- **Mongoose / MongoDB**: Structured NoSQL persistence with optimized indexes on `sessionId`, `url`, and `timestamp` fields.

### Dashboard UI
- **React** (powered by **Vite**): Clean UI structure.
- **Vanilla CSS**: Custom glassmorphic layout system with dark styling, custom timeline animations, and responsive browser canvas overlays.

---

## 📂 Project Architecture

```
user-analytics-app/
├── backend/
│   ├── src/
│   │   ├── models/
│   │   │   └── event.js   # Mongoose event schema definition
│   │   ├── db.js          # DB connector with error & retry handlers
│   │   └── index.js       # Express endpoints & aggregator pipeline
│   ├── .env               # Environment configuration
│   └── package.json
├── tracker/
│   └── tracker.js         # Self-executing client tracking script
├── demo/
│   └── index.html         # Rich store simulation with event triggers
├── dashboard/
│   ├── src/
│   │   ├── components/
│   │   │   ├── SessionsView.jsx  # Lists sessions & vertical timelines
│   │   │   └── HeatmapView.jsx   # Page selector with coordinates overlay
│   │   ├── App.jsx        # Dashboard core & health audit panel
│   │   ├── index.css      # Dark glassmorphic styling sheet
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
└── README.md              # Project documentation
```

---

## ⚙️ Assumptions & Technical Trade-offs

1. **SPA vs Multi-page Tracking**: E-commerce storefronts increasingly use Single Page Application architectures (Next.js, React). The tracking script intercepts SPA navigation by monkey-patching `history.pushState` / `replaceState` and listening to `popstate` / `hashchange` to capture internal route updates.
2. **Heatmap Scale Alignment**: Click heatmaps face a challenge: users have varying screen widths, while a dashboard has a fixed screen size. To make heat maps reliable, the tracker captures page width (`window.innerWidth`) alongside click positions. The dashboard uses a **Responsive %** calculation: `(clickX / windowWidth) * simulatedPageWidth`, so dots align perfectly on elements regardless of screen sizing.
3. **Session Definition**: Session ID is persisted in `localStorage` indefinitely to represent a return visitor session. A production tracker would set a session timeout (e.g. 30 mins) using timestamp diffs or session cookies.
4. **Data Aggregation**: For speed and low CPU utilization, the `/api/sessions` list calculates stats (total events, landing page, timestamps, session duration) on-the-fly using MongoDB's `$group` aggregate pipeline. In high-traffic systems, these are pre-aggregated in redis/clickhouse or specialized analytical databases.
