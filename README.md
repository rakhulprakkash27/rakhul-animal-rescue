# Animal Rescue Connection

A full-stack application for reporting animals in need and coordinating rescue teams.

## Structure

- `frontend`: React and Vite client
- `backend`: Express API and Socket.IO server

## Development

Install dependencies in each package, then run `npm run dev` from `frontend` or `backend`.

## Rescue report notifications

Reports are stored through the existing MongoDB connection, and uploaded images are saved under `backend/uploads`. Use a reachable, persistent MongoDB instance in `backend/.env`; the in-memory fallback is for local development and does not survive a backend restart.

Add these server-only settings to `backend/.env`:

```env
JWT_SECRET=replace-with-a-random-secret
SMTP_HOST=your-smtp-host
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM=Rescue Connection <your-verified-sender@example.com>
RESCUE_TEAM_EMAIL=rescue-team@example.com
```

Generate a signing secret in PowerShell with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

SMTP settings are required to deliver email. They stay in `backend/.env`; never place them in a `VITE_` variable. If SMTP delivery is unavailable, the report remains saved, the in-app notification is retained, and the submitter sees a delivery warning.

For stable sessions, set `JWT_SECRET` to the generated value. Local development uses a temporary random signing key if it is omitted, so users will need to sign in again after a backend restart. Production requires an explicit `JWT_SECRET`.

New accounts are regular users. To grant dashboard access, register the intended rescue/admin account, then set its `role` to `admin` or `rescue` on that user's document in the MongoDB `users` collection (for example, in MongoDB Compass or `mongosh` connected to the database selected by `MONGO_URI`):

```javascript
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

Sign out and back in after changing the role. The admin dashboard and report contact details require a signed-in rescue/admin account.

From the repository root, run the frontend and backend together:

```powershell
npm run dev
```

Alternatively, run `npm --prefix backend run dev` and `npm --prefix frontend run dev` in separate terminals.

## Assistant

The Help assistant works out of the box with grounded answers about the application. To enable a hosted AI provider, add these variables to `backend/.env`:

```env
AI_API_KEY=your-provider-key
AI_MODEL=gpt-4o-mini
AI_API_URL=https://api.openai.com/v1/chat/completions
```

The key stays on the backend. If the provider is unavailable, the assistant falls back to the built-in rescue workflow answers.