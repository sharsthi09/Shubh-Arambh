# Shubh Arambh 4.0 · UPDESH — Website + Live MongoDB Bookings

Scroll-driven golden glitter logo reveal website with PhonePe QR payment, mandatory **payment screenshot upload**, **MongoDB Atlas** live database storage (via Vercel Serverless Functions), and a protected **`/admin.html`** live bookings dashboard.

## 1. Local Preview

Double-click **`start-server.bat`** to link the animation frames, copy `payment-qr.jpg` and `assets/*.jpg`, and open **http://localhost:8080**.

*(Note: Plain Python `http.server` serves the frontend only. To test live MongoDB form submissions locally, run `npx vercel dev` after creating `.env.local` from `.env.example`.)*

## 2. MongoDB Atlas Setup (Free Live Database)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0** cluster.
2. Create a database user (save the username & password).
3. Under **Network Access**, add `0.0.0.0/0` (allows Vercel Serverless Functions to connect).
4. Click **Connect → Drivers → Node.js** and copy your connection string (`MONGODB_URI`).

## 3. Prepare Assets & Push to GitHub

Double-click **`deploy-to-github.bat`** (copies active frames `047–192`, `payment-qr.jpg`, and `assets/*.jpg` and pushes straight to `https://github.com/sharsthi09/Shubh-Arambh.git`), **or** run manually after `prepare-deploy.bat`:
```bash
git init
git add .
git commit -m "Shubh Arambh 4.0 website with MongoDB booking API"
git branch -M main
git remote add origin https://github.com/sharsthi09/Shubh-Arambh.git
git push -u origin main
```

## 4. Deploy to Vercel (With Live Database)

1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Add these **Environment Variables** in Vercel Project Settings:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `MONGODB_DB` = `shubh_arambh`
   - `ADMIN_KEY` = any strong secret password for `/admin.html`
3. Click **Deploy**.
4. Live endpoints once deployed:
   - Public site: `https://<your-site>.vercel.app/`
   - Live booking API: `POST /api/bookings` (stores form + screenshot in `bookings` collection)
   - Admin bookings table: `https://<your-site>.vercel.app/admin.html` (enter your `ADMIN_KEY`, search any detail, export CSV, click **View** for full details + payment screenshot)
   - Entry details page: `/admin-entry.html?id=<ref-id>` (opened from the **View** button)

## Security Notes

- Never commit `.env` or `.env.local` (already excluded in `.gitignore`).
- Pass prices are verified **server-side** in `api/bookings.js`.
- `/api/admin-bookings` requires your `ADMIN_KEY` header on every request.