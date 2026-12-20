# ParkEasy — Smart Parking Platform

ParkEasy is a full-featured parking platform for Hubli–Dharwad (Hubballi & Dharwad): discover locations on a live city map, compare dynamic prices, reserve a specific slot, pay from a wallet, enter with a QR-style pass, earn loyalty points, and manage everything from an admin analytics dashboard.

> Built by **Uday Belavadi**, final-year B.E. Information Science and Engineering student at SDMCET (Batch of 2027).

**Live demo:** https://parkeasy-five.vercel.app

## Demo accounts
| Role | Email | Password |
|---|---|---|
| 👤 User | `user@parkeasy.in` | `user123` |
| 🛠️ Admin | `admin@parkeasy.in` | `admin123` |
| 🏠 Owner | `owner@parkeasy.in` | `owner123` |

One-tap demo login is available on the login screen. Sign-up creates a local account with ₹500 wallet bonus.

> 🔐 **Login required:** without login/sign-up there is no access to the website — logged-out visitors see only the landing + login/sign-up screen (no locations, map, booking, wallet, or dashboards). After login the full site opens; logout returns to the login screen. A persisted session keeps you logged in across reloads.

## Features

- **Professional landing & login** — polished typography/spacing/colour system, sticky header, structured footer, trust badges, live stats, how-it-works and demo testimonials on the login gate, consistent buttons/cards, tidy icon use, fully responsive (dark + light)

### Accounts, dashboards & payments
- 🔐 **Login gate + login / sign up** — the whole site is behind login (logged out = landing/login screen only, logout returns there); local demo accounts with user/admin roles, session persistence, role switch for admins, per-user wallet/points/favourites
- 📊 **User dashboard (clean redesign)** — left sidebar (profile, section tabs, wallet card; becomes a horizontal tab bar on mobile), greeting header, 4 stat cards (active bookings / wallet / loyalty / total paid), highlighted next-booking card with entry pass + extend, wallet & favourites panels, latest notifications, and separate tabs for Bookings, Favourites, Notifications, and Profile so nothing is cluttered on one screen
- 💳 **Payment flow** — mock checkout with **UPI, Card, or Wallet**, validation (UPI format, card Luhn/expiry/CVV), **OTP confirmation** (demo OTP shown on screen), used for bookings, wallet top-ups, and booking extensions
- 🧾 **Invoices & receipts** — invoice per payment, print/save PDF, download, refund to wallet
- 🧾 **Transaction history** — every payment/refund with method, status, and invoice id
- ↩️ **Refunds** — cancellation policy refunds + admin/user payment refunds credited to wallet


### Discovery
- 🗺️ **Interactive twin-city map** — visual grid map of Hubli–Dharwad (Dharwad north-west, Hubballi south-east, PB Road between) with tappable pins showing live free-slot counts (red = full)
- 📍 **16 real locations** — Hubli: KLE Tech, Vidyanagar, Gokul Road, Hubli Railway Station, CBT Hubli, Deshpande Nagar, Akshay Colony, Tarihal · Dharwad: SDMCET, Jubilee Circle, Court Circle, Dharwad Railway Station, Karnatak University, Sattur, Kelgeri, NTTF — filter/search by Hubli or Dharwad zone
- 🧭 **Directions** — Google Maps directions link on every location card, booking modal, and owner list
- 📅 **Date/time availability** — pick date, start hour, and duration on the home page to filter to locations with free slots then; booking modal shows exact free/occupied/blocked counts for your window
- 🎫 **Monthly pass booking** — 30-day pass per location + vehicle type (price scales by vehicle, savings vs hourly shown), bought through the same UPI/Card/Wallet + OTP checkout, shown on the user dashboard with validity dates
- 🚗 **Saved vehicle plates** — save up to 5 plates (KA 25 format validated) in Profile, pick from saved plates at booking, plates auto-save on booking
- 🏠 **Owner role** — sign up / demo-login as owner, list your own parking space (name, area, address, Hubli/Dharwad zone, vehicle type, slots, ₹/hr, monthly pass) live instantly, and track earnings, 10% platform fee, payout, bookings, and passes in the owner dashboard
- 🖼️ **Location photo placeholders** — deterministic gradient + emoji photo header per location (no external images)
- 🌐 **Kannada / Hindi / English** — language toggle for key UI (nav, hero, search, booking, directions, monthly pass, owner)
- ☀️🌙 **Dark / light mode** — theme toggle in the header, persisted across reloads
- 🔍 **Search with suggestions** — autocomplete over areas, zones, and amenities as you type
- 🎛️ **Advanced filters** — vehicle type (Bike / Car / EV Car / SUV / Van), parking type, zone, amenity (EV charging, valet, car wash, shuttle…), minimum rating, max price, availability, favourites-only
- ↕️ **Sorting** — nearest, cheapest, top rated, most slots free, best value (rating ÷ price)
- ❤️ **Favourites** — save locations, filter to them instantly
- 16 locations with amenities, clearance height, monthly-pass pricing, and supported vehicle types

### Booking & pricing
- 💸 **Dynamic pricing engine** — per-vehicle base price set by admin (Bike/Car/EV/SUV/Van each have their own ₹/hr), timing surge during admin-configured peak windows, high-occupancy surge, low-demand and night discounts, with separate availability + price per vehicle and the reason shown on every card and quote before booking
- 🧾 **Transparent quote** — base, dynamic multiplier, long-stay discount (−8% at 4h, −15% at 8h), points redemption, total
- 🎯 **Choose your exact slot by priority** — visual slot grid for the chosen location + vehicle type (free / occupied / blocked) with per-slot attributes (🚪 near entry + walking distance, ⚡ EV charger, ☂️ covered, 📹 CCTV, 🏁 ground floor, 🛗 near lift, ↔️ wide) and per-slot premium/discount ₹/hr; priority chips (**⭐ Recommended, 🚪 Nearest entry, 💸 Cheapest, ⚡ EV charger, ☂️ Covered, 🏁 Ground floor**) auto-highlight and pre-select the best matching free slot, or tap any free slot yourself — the selected slot, priority, and attributes are saved on the booking, entry pass, invoice, and admin bookings, and that slot shows occupied for overlapping bookings
- 📱 **QR-style entry pass** — deterministic pass pattern generated from the booking code, with assigned slot (e.g. `C1-043`)
- 🎟️ **My bookings** — upcoming / past / cancelled tabs, **extend parking time by +1 / +2 / +4 hours** from My Bookings, the user dashboard, or the entry pass — each added hour is priced at that hour's current vehicle/peak-timing rate with a per-hour breakdown, the same slot is kept, availability in the extended window is checked before payment, and payment goes through the Wallet/UPI/Card + OTP checkout with invoice, loyalty points, and a notification, cancel with policy refunds (full ≥2h before, 50% within 2h)
- 👛 **Wallet** — top-ups with 5% cashback on ₹500+, full transaction history
- 🏆 **Loyalty program** — earn 1 pt/₹10 booked + 20 pts per review; redeem 100 pts = ₹10; Bronze → Silver → Gold → Platinum tiers with progress bar
- 🔔 **Notifications** — booking, cancellation, top-up, and product alerts with unread badges
- ⭐ **Reviews** — star breakdown chart, helpful votes, posting a review updates the location rating live

- 📆 **Pre-book & recurring bookings** — one-tap **Tomorrow** date, or **Daily / Weekdays (Mon–Fri)** recurring series (3–30 bookings, weekends skipped for weekdays) at the same slot/time, paid once through checkout; every date gets its own booking + entry pass
- ⚡ **EV charging by kWh** — add 10/20/30/50 kWh in booking, priced per kWh (**₹16/kWh** where EV charging is an amenity, ₹22/kWh elsewhere) with estimated charge time, included in quote/invoice/entry pass
- 🧑‍✈️ **Valet + car-wash add-ons** — valet parking ₹99 and car wash ₹149 ticked in checkout, shown on booking, entry pass, and invoice
- 💸 **Price comparison + cheapest-nearby alert** — home banner names the cheapest location for your vehicle right now (with next-cheapest), 🏆 badge on the cheapest card, one-tap alert to notifications, and a comparison table inside booking with savings/hr and switch-to-cheaper
- 🛟 **Support page / Help Centre** — login-required page linked from the header and footer with professional hero + contact card (support email, 24×7 in-app hours, Hubballi–Dharwad service area), six help-topic cards (**booking, payments, refunds, lost vehicle, EV charging, account & wallet**) that filter FAQs/pre-fill tickets/open chat, a searchable **FAQ accordion** (12 answers), a **contact/ticket form** (topic, priority, subject, optional booking/invoice code, message with validation), instant ticket codes, and a **ticket list with status** (open / in progress / resolved / closed) persisted locally — users see and close their own tickets, admins see all tickets and update status/replies
- 💬 **Support chat + lost-vehicle help** — floating Support button with topic chips (lost vehicle, refund, extend, EV, valet/wash, recurring, cheapest) and a local bot; **lost vehicle** replies with your exact slot, location, booking code, and Google Maps directions; chat persists locally
- 🎁 **Referral — earn points** — every user gets a referral code (Profile → Refer & earn, copy or WhatsApp share); friend applies it at sign-up or in Profile and **both earn 200 points**; own-code and duplicate applications are rejected

### Admin
- 🗂️ **Admin dashboard (clean redesign)** — proper tab bar (Overview / Locations & slots / Bookings / Users / Payments / Settings); stats and charts show only on Overview, each other section is its own panel with consistent spacing, the all-locations list lives inside Locations, and reset-demo sits in Settings instead of every tab
- 📊 **Analytics dashboard** — occupancy by location, earnings by day, demand-by-hour chart, average rating, EV coverage, busiest location
- ➕ **Add location** — admin creates a location (name, area, address, zone, type, icon, distance, monthly pass, map position, amenities) with **separate slots + price per vehicle type** (Bike / Car / EV Car / SUV / Van; 0 slots = not offered); it is live for users instantly and persists across reloads
- 🚗 **Per-vehicle slot pools** — every location has separate Bike/Car/EV/SUV/Van total, booked, blocked and ₹/hr price; admin edits each pool in a table, users see separate availability + price per vehicle on every card and in booking, and a booking consumes only that vehicle type's pool
- ⏰ **Timing (peak) pricing** — admin sets morning/evening peak windows and % increase per location; the surge price is shown to users before booking (card chips, start-hour options, quote breakdown) using the exact same calculation as admin
- 🧩 **Slot layout editor — full slot control** — per-vehicle visual slot grid (free / occupied / blocked, user-selected slots show their booking code); **click an empty ＋ cell to create a new slot there** (choose vehicle type, label, premium ₹/hr, attributes: near entry / EV charger / covered / CCTV / wide, and status), **click any slot to edit** its label, premium, attributes, or status (free / blocked / occupied), or **delete** it; configurable columns; blocked/deleted slots reduce that vehicle type's availability everywhere
- ✏️ **Edit / delete locations** — rename and update area, address, zone, type, icon, distance, monthly pass, and amenities, or delete a location entirely (booking history is kept)
- ⚙️ **Site settings** — announcement banner, maintenance mode (blocks new bookings with your message), and support email, applied instantly for users
- 👥 **Users / bookings / payments control** — promote/demote, enable/disable, wallet ±₹100 adjustments; cancel or mark bookings completed; refund any payment
- 💾 **Persistence** — spots, bookings, wallet, points, favourites, reviews, and notifications survive reloads via `localStorage`; old saved data is auto-upgraded to the new schema

## Tech Stack
React 18 · TypeScript · Vite · Vitest · CSS (no UI framework, no map library — the city map and charts are hand-built)

> The original full-stack design uses Node.js/Express REST APIs with Supabase (PostgreSQL) and Cloudinary. This build is a self-contained frontend of the complete product flow with local persistence, deployable on any static host. The QR pass is a locally generated visual code, not a scannable QR.

## Run locally
```bash
npm install
npm run dev     # http://localhost:5173
npm test        # 38 unit tests (search/filters, pricing, quotes, refunds, QR, analytics, auth, payments, slot priority, admin slots, Hubli-Dharwad, monthly pass, owner, i18n, recurring, EV kWh, add-ons, cheapest-nearby, support bot, referral, support page FAQ/tickets)
npm run build   # production build to dist/
```

## Project structure
```
src/
  App.tsx        # UI: auth, user/admin dashboards, checkout+OTP, invoices, map, booking, wallet, alerts
  logic.ts       # Pure business logic: dynamic pricing, quotes, loyalty, QR pattern, analytics, seed data
  logic.test.ts  # Vitest unit tests
  index.css      # Dark theme, map, charts, slot grid styling
```

## Roadmap
- Supabase backend (auth, bookings, wallet) + Express REST API
- Real payment gateway (Razorpay UPI/cards), scannable QR entry, live map tiles
- Corporate accounts, EV charger reservation, real owner payouts
