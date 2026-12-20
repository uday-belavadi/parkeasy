# ParkEasy — Online Parking Spot Booking

ParkEasy lets drivers search parking spots, reserve a slot, pay from an in-app wallet, cancel with instant refunds, and review locations — while admins manage slot layouts, pricing, and analytics.

> Built by **Uday Belavadi**, final-year B.E. Information Science and Engineering student at SDMCET (Batch of 2027).

**Live demo:** _deployment link to be added_

## Features
- 🔍 **Search & filter** 8 Bengaluru parking locations by area, max price, availability; sort by distance, price, or rating
- 🎟️ **Booking flow** — vehicle number, date, start hour, duration, live price summary
- 👛 **In-app wallet** — ₹500 welcome balance, top-ups, full transaction history
- ↩️ **Cancellation & refunds** — full refund 2+ hours before start, 50% within 2 hours, credited instantly to wallet
- ⭐ **Reviews** — read and post star reviews per location
- 🛠️ **Admin dashboard** — occupancy, bookings, earnings, cancellations; visual slot-layout grid; edit pricing and slot counts live
- 💾 **Persistence** — bookings, wallet, reviews, and admin edits survive reloads via `localStorage` (no backend keys needed for this demo build)

## Tech Stack
React 18 · TypeScript · Vite · Vitest · CSS (no UI framework)

> The original full-stack design uses Node.js/Express REST APIs with Supabase (PostgreSQL) and Cloudinary for media. This repository build is a self-contained frontend demo of the complete product flow with local persistence, so it can be deployed anywhere static hosting works.

## Run locally
```bash
npm install
npm run dev     # http://localhost:5173
npm test        # 6 unit tests (search, pricing, refunds, analytics)
npm run build   # production build to dist/
```

## Project structure
```
src/
  App.tsx        # UI: search, booking modal, wallet, admin
  logic.ts       # Pure business logic + seed data (spots, reviews)
  logic.test.ts  # Vitest unit tests
  index.css      # Dark theme styling
```

## Roadmap
- Supabase backend (auth, bookings, wallet) + Express REST API
- Real payments (UPI/Razorpay), QR entry passes
- Map view with live slot availability
