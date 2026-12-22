# Animal Rescue Connection

A full-stack community animal rescue platform connecting citizens who find injured or distressed animals with registered rescue teams and administrators in real time.

## Features

- **Modern Responsive UI**: React 19, Vite, Tailwind CSS v4, Lucide icons, Framer Motion animations, emerald/white/cream palette, dark mode toggle, skeleton loaders, and animated toast notifications.
- **Role-Based Portals**:
  - **Citizens (`user`)**: Register, report injured animals with photos and GPS pins, view rescue history with search/filters, and track live status updates.
  - **Rescue Teams (`rescue`)**: Register directly as a rescue squad, manage team availability/profile, accept incoming requests, and update status (`Pending` → `Accepted` → `In Progress` → `Rescued`).
  - **Administrators (`admin`)**: Real-time KPI dashboard, status breakdown chart, live alerts, team assignment, duplicate-image verification review modal, rescue team CRUD, and user role management.
- **Real-Time Communication**: Socket.IO powered live notifications and dashboard updates with persistent MongoDB notification storage.
- **GPS & Interactive Maps**: One-tap GPS capture (`navigator.geolocation`), OpenStreetMap Nominatim address search & reverse geocoding, draggable Leaflet map pin picker, and Google Maps directions links.
- **Secure Media Uploads**: `multipart/form-data` image uploads via Multer with magic-byte validation, SHA-256 duplicate-image detection, and **Cloudinary** integration (with local `/uploads` fallback in development).
- **Security Hardened**: JWT authentication, `bcryptjs` (12 salt rounds), Helmet headers, configurable CORS origin allowlist, rate limiting, and ObjectId/input validation.
- **Live Data Only**: Home page stats, team listings, dashboards, notifications, and search/filtering are powered 100% by MongoDB.

## Project Structure

```text
animal-rescue-connection/
├── backend/                  # Express 5, Mongoose, Socket.IO, Cloudinary, Multer
│   ├── src/
│   │   ├── config/           # db.js, cloudinary.js, security.js
│   │   ├── controllers/      # auth, rescue, team, admin, assistant
│   │   ├── middleware/       # auth, role, upload
│   │   ├── models/           # User, RescueTeam, RescueRequest, Notification
│   │   ├── routes/           # REST API routes
│   │   ├── services/         # Notifications & email service
│   │   ├── socket/           # Authenticated Socket.IO setup
│   │   └── utils/            # Validators, JWT, Haversine distance
│   └── .env.example
├── frontend/                 # React 19, Vite, Tailwind v4, Framer Motion, Leaflet
│   ├── src/
│   │   ├── components/       # Navbar, Footer, LocationPicker, MapView, ImageUploader, Modal, etc.
│   │   ├── context/          # AuthContext, ThemeContext
│   │   ├── hooks/            # useSocket
│   │   ├── pages/            # Home, Login, Register, ReportAnimal, UserDashboard, MyRequests, RequestDetails
│   │   │   ├── admin/        # AdminDashboard, AllRequests, AdminVerification, Teams, Users
│   │   │   └── rescue/       # RescueDashboard, RescueRequests, RescueProfile
│   │   ├── routes/           # Role-protected routes
│   │   └── services/         # Axios API client & services
│   ├── vercel.json
│   └── .env.example
├── render.yaml               # Render Web Service deployment blueprint
└── package.json              # Root scripts to run both frontend and backend
```

## Local Setup

### 1. Install dependencies

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure environment variables

Copy the example files and fill in your credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Generate a strong `JWT_SECRET`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

> **MongoDB**: Provide your MongoDB Atlas URI in `backend/.env` as `MONGO_URI`. In local development only, if local MongoDB is unreachable, the server falls back to `mongodb-memory-server` (data won't persist across restarts). In production (`NODE_ENV=production`), `MONGO_URI` and `JWT_SECRET` are strictly required.

> **Cloudinary**: Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env` to store images permanently on Cloudinary. Without them, images are stored temporarily under `backend/uploads` during local dev.

### 3. Run the application

From the repository root:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`
- Health Check: `http://localhost:5000/api/health`

## Creating an Admin Account

Self-registration allows `user` (citizen) and `rescue` (rescue team partner) roles only. To grant administrator access:

1. Register an account via `/register`.
2. Update the user's `role` in MongoDB Atlas (Data Explorer or `mongosh`):

```javascript
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

3. Sign out and sign back in to access `/admin`.

## Deploying to Production (Public URL)

### Step 1: Deploy Backend to Render

1. Push this repository to GitHub.
2. Go to [Render](https://render.com) → **New** → **Blueprint** (or **Web Service** pointing to `backend/`).
   - `render.yaml` is already included and configured for you!
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Add the environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<auto-generated-or-64-char-hex>`
   - `CLIENT_URL=https://your-app.vercel.app`
   - `CORS_ORIGINS=https://your-app.vercel.app`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `RESCUE_TEAM_EMAIL`, `AI_API_KEY`
4. Deploy and copy your public backend URL (e.g., `https://animal-rescue-connection-api.onrender.com`).

### Step 2: Deploy Frontend to Vercel

1. Go to [Vercel](https://vercel.com) → **Add New Project** → import this GitHub repo.
2. Set **Root Directory** to `frontend`.
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - `frontend/vercel.json` handles SPA client-side route rewrites and security headers.
3. Add Environment Variables in Vercel:
   - `VITE_API_URL=https://animal-rescue-connection-api.onrender.com/api`
   - `VITE_SOCKET_URL=https://animal-rescue-connection-api.onrender.com`
4. Deploy and copy your public Vercel URL (e.g., `https://animal-rescue-connection.vercel.app`).
5. Update `CLIENT_URL` and `CORS_ORIGINS` on Render to match your exact Vercel URL and redeploy the backend.

### Step 3: MongoDB Atlas Network Access

In MongoDB Atlas → **Network Access**, allow connections from your Render server IPs (or `0.0.0.0/0` for Render's dynamic outbound IPs) while using a strong database user password.

## Progressive Web App (PWA)

Animal Rescue is configured as an installable standalone PWA via `vite-plugin-pwa`:

- **App Name**: `Animal Rescue` (`display: standalone`, emerald theme `#059669`, cream splash background `#f8f9f4`)
- **Icons**: `192×192`, `512×512`, maskable `192×192` & `512×512`, and `180×180` Apple Touch Icon
- **Offline Safety**: Static assets and UI shell are cached safely via Workbox; `/api/*`, `/socket.io/*`, and `/uploads/*` always use `NetworkOnly` so live rescue reports and auth calls are never faked or stale.
- **Offline Reporting Guard**: A sticky offline banner appears immediately when the device loses connection, and the report submit button stays disabled until connectivity returns.
- **Camera & GPS**: Mobile devices support direct camera capture (`capture="environment"`) and GPS location pinning over HTTPS (`Permissions-Policy: camera=(self), geolocation=(self)`).

### Installing Animal Rescue

- **Android (Chrome / Edge)**: Open the public HTTPS URL → tap **Install App** in the header/footer (or browser menu `⋮` → **Install app**).
- **iPhone / iPad (Safari)**: Open the public HTTPS URL in Safari → tap **Share** (`↑`) → **Add to Home Screen** → **Add**.
- **Laptop / Desktop (Windows / macOS — Chrome / Edge)**: Click the **Install icon** in the address bar or click **Install App** in the app navigation.

## Key API Endpoints

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server, DB & Cloudinary status |
| `GET` | `/api/stats` | Public | Live MongoDB rescue statistics |
| `POST` | `/api/auth/register` | Public | Register citizen or rescue team |
| `POST` | `/api/auth/login` | Public | Login & receive JWT |
| `GET` | `/api/auth/me` | Auth | Current user profile & team |
| `GET` | `/api/teams` | Public | List registered rescue teams |
| `GET` / `PATCH` | `/api/teams/mine` | Rescue/Admin | Manage own rescue team profile |
| `POST` | `/api/rescue/requests` | Auth | Submit report (supports multipart image + GPS) |
| `GET` | `/api/rescue/requests/mine` | Auth | User's rescue history (search & filter) |
| `GET` | `/api/rescue/requests` | Rescue/Admin | Search & filter all requests |
| `GET` | `/api/rescue/requests/:id` | Auth | Report details (owner/rescue/admin) |
| `PATCH` | `/api/rescue/requests/:id/status` | Rescue/Admin | Update rescue status + timeline note |
| `POST` | `/api/rescue/requests/:id/accept` | Rescue/Admin | Accept an open rescue request |
| `POST` | `/api/rescue/requests/:id/assign` | Admin | Assign a rescue team to a request |
| `GET` | `/api/rescue/notifications/mine` | Auth | User/team/admin notifications |
| `GET` | `/api/admin/dashboard` | Admin | KPI stats & status breakdown |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/admin/teams` | Admin | Manage rescue teams |
| `GET` / `PATCH` / `DELETE` | `/api/admin/users` | Admin | Manage users & roles |
| `GET` / `PATCH` | `/api/admin/verification` | Admin | Review flagged duplicate-image reports |
| `POST` | `/api/assistant/chat` | Public | Built-in or AI-powered help assistant |

## License

Built for community animal welfare and rescue coordination.
