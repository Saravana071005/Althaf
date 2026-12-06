# ALTAF FOOD COURT — Master Ecosystem Monorepo

Complete full-stack restaurant management monorepo for **ALTAF FOOD COURT**, consisting of **three separate React + Vite websites** powered by **one shared Node.js + Express backend**, **one MongoDB Atlas database**, **one Cloudinary account**, and **Socket.IO** real-time synchronization.

---

## Monorepo Architecture

```text
altaf-food-court/
  apps/
    admin/          # Project 01: Owner Admin & Chef Kitchen Control Center (Port 5174)
    ordering/       # Project 02: Customer Dine-In QR Ordering Website (Port 5173)
    availability/   # Project 03: Public Food Availability Website (Port 5175)
  backend/          # Shared Node.js + Express + MongoDB + Cloudinary + Socket.IO API (Port 5000)
  shared/           # Shared constants, formatters, and design tokens
  package.json
  package-lock.json
  README.md
  .gitignore
```

---

## 1. Environment Variables

Copy each `.env.example` to `.env` (never commit `.env` files):

### Backend (`backend/.env`)
- `MONGODB_URI` — MongoDB Atlas connection string
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Single Cloudinary account
- `JWT_SECRET` — Random secret for Admin JWT authentication
- `CLIENT_ADMIN_URL`, `CLIENT_ORDERING_URL`, `CLIENT_AVAILABILITY_URL` — Allowed CORS origins
- `ADMIN_DEFAULT_ID` (`ALTAF-ADMIN`) / `ADMIN_DEFAULT_PASSWORD` (`Altaf@2026`)

### Each Frontend (`apps/admin/.env`, `apps/ordering/.env`, `apps/availability/.env`)
- `VITE_API_BASE_URL` — Shared backend URL (e.g. `http://localhost:5000` locally or deployed API URL)
- `apps/admin/.env` also sets `VITE_ORDERING_APP_URL` and `VITE_AVAILABILITY_APP_URL`

---

## 2. Local Development Setup

Install all workspace dependencies from the repository root:

```bash
npm install
```

Start the shared backend and each frontend independently:

```bash
npm run dev:backend       # http://localhost:5000
npm run dev:ordering      # http://localhost:5173
npm run dev:admin         # http://localhost:5174
npm run dev:availability  # http://localhost:5175
```

Run production builds across all applications:

```bash
npm run build:all
npm run check:backend
```

---

## 3. Vercel Deployment Architecture

Connect the single GitHub repository (`altaf-food-court`) to **three separate Vercel frontend projects**:

1. **Project 01 (`altaf-admin`)** — Root Directory: `apps/admin`
2. **Project 02 (`altaf-ordering`)** — Root Directory: `apps/ordering`
3. **Project 03 (`altaf-availability`)** — Root Directory: `apps/availability`

Deploy `backend/` once as the single shared Node.js + Express + Socket.IO API service (for example on Render, Railway, or Fly.io with WebSockets enabled), and configure its URL in `VITE_API_BASE_URL` across all three Vercel projects.
