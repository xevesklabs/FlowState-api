# FlowState API

Lightweight telemetry and download tracking API for the **FlowState** desktop productivity app and marketing website.

* **Live API:** Deployed on Render (`https://flowstate-api-x8bf.onrender.com`)
* **Website:** [flowstate.xevesk.com](https://flowstate.xevesk.com)
* **Desktop App:** [github.com/xevesklabs/FlowState](https://github.com/xevesklabs/FlowState)

> User productivity data (tasks, notes, habits, Pomodoro sessions) stays strictly local on the user's device inside IndexedDB and is never sent to this API.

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
| `GET` | `/api/downloads/:platform` | Increments the platform download count (`windows`, `mac`, `linux`) in MongoDB and redirects to the corresponding GitHub Release asset. |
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
