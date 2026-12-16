# FlowState API

Lightweight telemetry and download tracking API for the **FlowState** desktop productivity app and marketing website.

* **Live API:** Deployed on Render (`https://flowstate-api-x8bf.onrender.com`)
* **Website:** [flowstate.xevesk.com](https://flowstate.xevesk.com)
* **Desktop Source:** [github.com/xevesklabs/FlowState-Private](https://github.com/xevesklabs/FlowState-Private)
* **Desktop Releases:** [github.com/xevesklabs/FlowState-Releases](https://github.com/xevesklabs/FlowState-Releases)

> **API vs. Desktop Persistence Separation:** User productivity data (tasks, notes, habits, Focus sessions, entity links, theme profiles, workspace layouts) stays strictly local on the user's device inside Rust-managed SQLite (`flowstate.db`) and is **never** sent to or stored by this API. The desktop app depends on this API only for optional anonymous launch telemetry pings (`POST /api/telemetry/ping`).

---

## Stack

* **Runtime:** Node.js
* **Framework:** Express 5
* **Database:** MongoDB Atlas via Mongoose 9
* **Security & Middleware:** `helmet`, `cors`, `express-rate-limit`, `morgan`, `dotenv`

---

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check returning `{ status: 'OK', dbConnected: boolean }`. |
| `GET` | `/api/stats` | Returns `{ totalDownloads }` summed from MongoDB (`1420` fallback when DB is disconnected locally). |
| `GET` | `/api/downloads/:platform` | Increments the platform download count (`windows` for v1.0.0; non-Windows returns 404 until v2) in MongoDB and redirects to the corresponding GitHub Release asset. |
| `POST` | `/api/telemetry/ping` | Records an anonymous app telemetry event (`{ clientId, appVersion, platform, event }`); requires `clientId`. |

---

## Data Models

* **`models/Download.js`:** `{ platform (unique), count, lastDownloaded }`
* **`models/Telemetry.js`:** `{ clientId (indexed), appVersion, platform, event (required), timestamp }`

---

## Security & CORS

* **Rate Limiting:** `/api/*` routes are limited to `100` requests per `15` minutes per IP via `express-rate-limit`.
* **CORS Allowlist:** Configured in `server.js` for:
  * `https://flowstate.xevesk.com` (production marketing site)
  * `http://localhost:5173` (local website Vite dev server)
  * `http://localhost:1420` (local Tauri dev server)
  * `http://tauri.localhost`, `https://tauri.localhost`, `tauri://localhost` (packaged Tauri production webviews)

---

## Environment Variables

Create a `.env` file locally (never commit `.env` to Git):

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database>?retryWrites=true&w=majority
```

---

## Local Development & Deployment

```bash
npm install
npm run dev     # Starts server with node --watch
npm start       # Runs node server.js (used by Render)
```

### Render Configuration
* **Language:** Node
* **Build Command:** `npm install`
* **Start Command:** `npm start`
* **Health Check Path:** `/health`
* **Environment Variables:** Set `MONGO_URI` (and optionally `PORT`), and ensure MongoDB Atlas Network Access permits Render's outbound connections.

---

## Current Status & Known Limitations

* **Testing:** `package.json` does not currently include automated unit/integration tests or a linter script; route behavior is validated manually or via local requests (`GET /health`, `GET /api/stats`).
* **Authentication:** Public endpoints without user accounts (no user PII or workspace data is handled); `/api/*` relies on IP-based rate limiting and explicit origin CORS allowlisting.
* **Local Fallback:** When `MONGO_URI` is unset or disconnected locally, `/api/stats` returns `{ totalDownloads: 1420 }` and `/api/downloads/:platform` skips the MongoDB write while still redirecting.
* **Download Redirect Targets:** `RELEASE_URLS.windows` in `server.js` targets `https://github.com/xevesklabs/FlowState-Releases/releases/download/v1.0.0/FlowState_1.0.0_x64-setup.exe`. Non-Windows targets return `404 { error: 'Unsupported platform' }` until v2 releases are published.
