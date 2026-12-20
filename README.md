# ParkEasy — Smart Parking Platform

ParkEasy is a full-featured parking platform for Bengaluru: discover locations on a live city map, compare dynamic prices, reserve a specific slot, pay from a wallet, enter with a QR-style pass, earn loyalty points, and manage everything from an admin analytics dashboard.

> Built by **Uday Belavadi**, final-year B.E. Information Science and Engineering student at SDMCET (Batch of 2027).

**Live demo:** https://parkeasy-five.vercel.app

## Features

### Discovery
- 🗺️ **Interactive city map** — visual grid map of Bengaluru with roads, zones, your location, and tappable pins showing live free-slot counts (red = full)
- 🔍 **Search with suggestions** — autocomplete over areas, zones, and amenities as you type
- 🎛️ **Advanced filters** — vehicle type (Bike / Car / EV Car / SUV / Van), parking type, zone, amenity (EV charging, valet, car wash, shuttle…), minimum rating, max price, availability, favourites-only
- ↕️ **Sorting** — nearest, cheapest, top rated, most slots free, best value (rating ÷ price)
- ❤️ **Favourites** — save locations, filter to them instantly
- 10 locations with amenities, clearance height, monthly-pass pricing, and supported vehicle types

### Booking & pricing
- 💸 **Dynamic pricing engine** — peak-hour and high-occupancy surge, low-demand and night discounts, per-vehicle multipliers (bike 0.5× → van 1.6×), with the reason shown on every card and quote
- 🧾 **Transparent quote** — base, dynamic multiplier, long-stay discount (−8% at 4h, −15% at 8h), points redemption, total
- 📱 **QR-style entry pass** — deterministic pass pattern generated from the booking code, with assigned slot (e.g. `C1-043`)
- 🎟️ **My bookings** — upcoming / past / cancelled tabs, extend by 1 hour at live price, cancel with policy refunds (full ≥2h before, 50% within 2h)
- 👛 **Wallet** — top-ups with 5% cashback on ₹500+, full transaction history
- 🏆 **Loyalty program** — earn 1 pt/₹10 booked + 20 pts per review; redeem 100 pts = ₹10; Bronze → Silver → Gold → Platinum tiers with progress bar
- 🔔 **Notifications** — booking, cancellation, top-up, and product alerts with unread badges
- ⭐ **Reviews** — star breakdown chart, helpful votes, posting a review updates the location rating live

### Admin
- 📊 **Analytics dashboard** — occupancy by location, earnings by day, demand-by-hour chart, average rating, EV coverage, busiest location
- 🧩 **Slot layout editor** — visual slot grid (free / occupied / blocked), click to block slots for maintenance, configurable columns, live price and capacity editing; blocked slots reduce bookable availability everywhere
- 💾 **Persistence** — spots, bookings, wallet, points, favourites, reviews, and notifications survive reloads via `localStorage`; old saved data is auto-upgraded to the new schema

## Tech Stack
React 18 · TypeScript · Vite · Vitest · CSS (no UI framework, no map library — the city map and charts are hand-built)

> The original full-stack design uses Node.js/Express REST APIs with Supabase (PostgreSQL) and Cloudinary. This build is a self-contained frontend of the complete product flow with local persistence, deployable on any static host. The QR pass is a locally generated visual code, not a scannable QR.

## Run locally
```bash
npm install
npm run dev     # http://localhost:5173
npm test        # 10 unit tests (search/filters, dynamic pricing, quotes, refunds, QR codes, analytics, schema upgrade)
npm run build   # production build to dist/
```

## Project structure
```
src/
  App.tsx        # UI: map, search/filters, booking + pass, wallet/loyalty, alerts, admin
  logic.ts       # Pure business logic: dynamic pricing, quotes, loyalty, QR pattern, analytics, seed data
  logic.test.ts  # Vitest unit tests
  index.css      # Dark theme, map, charts, slot grid styling
```

## Roadmap
- Supabase backend (auth, bookings, wallet) + Express REST API
- Real payments (UPI/Razorpay), scannable QR entry, live map tiles
- Monthly passes, corporate accounts, EV charger reservation
