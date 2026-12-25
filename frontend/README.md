# FoodFlow Frontend

React 19 + Vite 8 single-page application for FoodFlow.

## Local development

```powershell
npm install
npm run dev
```

The dev server runs on `http://localhost:5173`. `frontend/.env.development` sets `VITE_API_URL=http://localhost:8080/api`, so local development calls the local Spring Boot backend directly (CORS already allows `http://localhost:5173`). If `.env.development` is removed, the client falls back to `/api` and Vite proxies it to `http://localhost:8080` (override with `VITE_DEV_PROXY_TARGET`). See the root [`README.md`](../README.md) for full setup instructions.

## Environment variables

`.env.development` is committed with the local backend URL (`http://localhost:8080/api`) and contains no secrets. Do **not** commit `.env.local` or `.env.production`; configure production values in Vercel.

| Variable | When | Description |
|----------|------|-------------|
| `VITE_API_URL` | Production / Vercel | Deployed backend origin (`https://api.example.com`) or full `/api` URL (`https://api.example.com/api`). Leave empty locally to use the Vite proxy. |
| `VITE_DEV_PROXY_TARGET` | Local dev only | Backend target for the Vite `/api` proxy (default `http://localhost:8080`). Not baked into production builds. |

Vite only exposes variables prefixed with `VITE_` to browser code. Never put secrets in `VITE_*` variables.

## Scripts

```powershell
npm run dev       # start dev server on 5173
npm run lint      # ESLint
npm run build     # production build -> dist/
npm run preview   # preview production build on 4173
```

## Vercel deployment

Import the repository into Vercel and use:

- **Framework Preset:** Vite
- **Root Directory:** `frontend`
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_URL` = your deployed Spring Boot backend URL (for example `https://foodflow-api.onrender.com`)

`vercel.json` configures the build settings and the SPA rewrite so React Router routes such as `/restaurants/1`, `/login`, `/cart`, and `/admin/dashboard` work on direct load and refresh. After changing `VITE_API_URL`, trigger a new deployment because Vite injects environment variables at build time.
