# Barber Staff Dashboard

The separate Vue dashboard for shop owners and barbers. Laravel remains the API and database. The project uses Vue, Vue Router, Axios, Pinia, Tailwind CSS, and Lucide icons.

## Run locally

1. Keep the Laravel barber-system app running at `http://127.0.0.1:8000`.
2. Open a terminal inside this folder. Use Node.js 22.12+ or Node.js 24.

   ```sh
   npm ci
   npm run dev
   ```

3. Open `http://localhost:5174`. Sign in with an accepted shop owner or barber account. You can also open an explicit owner or barber demo from the sign-in page without Laravel.

If Laravel runs on a different port, copy `.env.example` to `.env`, set `LARAVEL_API_TARGET`, and restart Vite. Vite forwards the default `/api` requests to Laravel. It never falls back to demo data on a live API error.

## Live features

| Feature | Owner | Barber |
| --- | --- | --- |
| Sign in and switch active shops | Yes | Yes |
| Appointments | Shop appointments | Assigned appointments |
| Team | Shop members and roles | — |
| Create appointment | POST to Laravel | — |
| Update status | — | PATCH an assigned appointment |

Overview metrics reflect the appointments currently loaded from the API and the team count for owners. The appointments page search and status filter apply to the current page. Appointment times are shown in the browser’s local time. The app normalizes new appointment times to UTC for Laravel.

The write actions require the appointment routes added to the Laravel app and a token with `appointments:write`. Sign in again if you have an older token.

```text
POST  /api/login
GET   /api/user
POST  /api/logout
GET   /api/shops
GET   /api/shops/{shop}/team
GET   /api/shops/{shop}/appointments?page=1
POST  /api/shops/{shop}/appointments
PATCH /api/shops/{shop}/appointments/{appointment}/status
```

The existing Laravel role and assignment checks control access. The live bearer token is retained in the current browser tab and revoked on sign-out.

## Demo features

- Opening hours, staff shifts, chairs, and service presets are saved only in this browser, separately per shop and preview mode.
- Demo schedules do not control Laravel’s availability and demo settings are never submitted to Laravel.
- The explicit preview modes use sample accounts, team members, and appointments. Preview appointment edits are temporary.

## Production build

```sh
npm run build
```

Serve `dist/` with a fallback to `index.html` for Vue routes. Forward `/api` from the frontend host to Laravel, or set `VITE_API_BASE_URL` to the Laravel API base (for example `https://api.example.com/api`) before building. When using a separate origin, allow the deployed frontend origin in Laravel CORS.
# Barber-Client-Dashboard
