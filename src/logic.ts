export type VehicleType = 'Car' | 'Bike' | 'EV Car' | 'SUV' | 'Van'
export interface Spot {
  id: string; name: string; area: string; city: string; address: string;
  pricePerHour: number; totalSlots: number; bookedSlots: number;
  rating: number; reviews: number; amenities: string[]; type: 'Covered' | 'Open' | 'Basement';
  distanceKm: number; image: string;
  x: number; y: number; zone: string; vehicles: VehicleType[]; blockedSlots: number;
  openHour: number; closeHour: number; monthlyPass: number; clearanceM: number;
}
export interface Booking {
  userId?: string; userName?: string; paymentId?: string; paymentMethod?: PaymentMethod;
  id: string; code: string; spotId: string; spotName: string; vehicle: string; vehicleType: VehicleType;
  date: string; startHour: number; hours: number; amount: number; baseAmount: number; discount: number;
  slot: string; status: 'confirmed' | 'cancelled' | 'completed'; createdAt: string; pointsEarned: number;
}
export interface Review { id: string; spotId: string; author: string; rating: number; text: string; date: string; helpful: number }
export interface Txn { id: string; label: string; amount: number; date: string; userId?: string; method?: PaymentMethod; status?: 'success'|'refunded'|'pending'; invoiceId?: string }
export interface Notice { id: string; icon: string; title: string; body: string; date: string; read: boolean }

export const VEHICLES: { type: VehicleType; icon: string; multiplier: number }[] = [
  { type: 'Bike', icon: '🏍️', multiplier: 0.5 },
  { type: 'Car', icon: '🚗', multiplier: 1 },
  { type: 'EV Car', icon: '⚡🚗', multiplier: 1.1 },
  { type: 'SUV', icon: '🚙', multiplier: 1.3 },
  { type: 'Van', icon: '🚐', multiplier: 1.6 },
]
export const vehicleMultiplier = (v: VehicleType) => VEHICLES.find(x => x.type === v)?.multiplier ?? 1

const base = { city: 'Bengaluru', blockedSlots: 0, openHour: 0, closeHour: 24, clearanceM: 2.1 }
export const seedSpots: Spot[] = [
  { ...base, id:'s1', name:'MG Road Central Parking', area:'MG Road', address:'12 MG Road, near Trinity Metro', pricePerHour:40, totalSlots:60, bookedSlots:42, rating:4.6, reviews:128, amenities:['CCTV','EV charging','24x7','Covered','Valet','Restroom'], type:'Covered', distanceKm:0.8, image:'🅿️', x:46, y:38, zone:'Central', vehicles:['Bike','Car','EV Car','SUV'], monthlyPass:4500 },
  { ...base, id:'s2', name:'Koramangala Forum Lot', area:'Koramangala', address:'Hosur Road, Koramangala 5th Block', pricePerHour:50, totalSlots:120, bookedSlots:97, rating:4.4, reviews:342, amenities:['CCTV','Valet','EV charging','Car wash','Restroom'], type:'Basement', distanceKm:2.1, image:'🏬', x:58, y:68, zone:'South-East', vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:5500, clearanceM:2.4 },
  { ...base, id:'s3', name:'Indiranagar 100 Ft Road', area:'Indiranagar', address:'100 Feet Road, Indiranagar', pricePerHour:30, totalSlots:40, bookedSlots:18, rating:4.2, reviews:86, amenities:['CCTV','24x7','Security'], type:'Open', distanceKm:3.4, image:'🌳', x:66, y:34, zone:'East', vehicles:['Bike','Car','SUV'], monthlyPass:3000, clearanceM:3 },
  { ...base, id:'s4', name:'Whitefield Tech Park P2', area:'Whitefield', address:'ITPL Main Road, Whitefield', pricePerHour:25, totalSlots:200, bookedSlots:151, rating:4.5, reviews:210, amenities:['CCTV','EV charging','Covered','Security','Shuttle'], type:'Covered', distanceKm:5.2, image:'🏢', x:88, y:30, zone:'East', vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:2800, clearanceM:2.6 },
  { ...base, id:'s5', name:'HSR Layout Sector 1', area:'HSR Layout', address:'27th Main, HSR Sector 1', pricePerHour:20, totalSlots:35, bookedSlots:35, rating:4.0, reviews:54, amenities:['Security'], type:'Open', distanceKm:4.0, image:'🏘️', x:62, y:82, zone:'South-East', vehicles:['Bike','Car'], monthlyPass:2000, clearanceM:3 },
  { ...base, id:'s6', name:'Electronic City Phase 1', area:'Electronic City', address:'Hosur Road, E-City Phase 1', pricePerHour:15, totalSlots:150, bookedSlots:64, rating:4.3, reviews:167, amenities:['CCTV','Covered','24x7','Shuttle'], type:'Basement', distanceKm:7.8, image:'💻', x:52, y:94, zone:'South', vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:1800, clearanceM:2.5 },
  { ...base, id:'s7', name:'Jayanagar 4th Block', area:'Jayanagar', address:'9th Main, Jayanagar 4th Block', pricePerHour:20, totalSlots:50, bookedSlots:22, rating:4.7, reviews:93, amenities:['CCTV','Security','EV charging','Restroom'], type:'Open', distanceKm:3.9, image:'🌿', x:36, y:74, zone:'South', vehicles:['Bike','Car','EV Car','SUV'], monthlyPass:2200, clearanceM:3 },
  { ...base, id:'s8', name:'Hebbal Flyover Parking', area:'Hebbal', address:'Bellary Road, Hebbal', pricePerHour:35, totalSlots:80, bookedSlots:71, rating:4.1, reviews:61, amenities:['24x7','CCTV','Security'], type:'Covered', distanceKm:6.3, image:'🌉', x:42, y:12, zone:'North', vehicles:['Bike','Car','SUV','Van'], monthlyPass:3500, clearanceM:2.8 },
  { ...base, id:'s9', name:'Majestic Transit Hub', area:'Majestic', address:'Kempegowda Bus Station, Majestic', pricePerHour:20, totalSlots:300, bookedSlots:188, rating:4.0, reviews:512, amenities:['CCTV','24x7','Security','Restroom','Shuttle'], type:'Basement', distanceKm:1.6, image:'🚌', x:30, y:42, zone:'Central', vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:2400, clearanceM:2.6 },
  { ...base, id:'s10', name:'Yelahanka New Town', area:'Yelahanka', address:'Doddaballapur Road, Yelahanka', pricePerHour:15, totalSlots:90, bookedSlots:31, rating:4.3, reviews:74, amenities:['CCTV','EV charging','Security'], type:'Open', distanceKm:9.4, image:'🌤️', x:48, y:4, zone:'North', vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:1600, clearanceM:3 },
]

export const seedReviews: Review[] = [
  { id:'r1', spotId:'s1', author:'Priya S.', rating:5, text:'Booked in under a minute, slot was ready when I arrived. EV charging worked great.', date:'2026-12-12', helpful:14 },
  { id:'r2', spotId:'s1', author:'Rahul M.', rating:4, text:'Clean and secure. Entry gets busy on weekends.', date:'2026-12-08', helpful:6 },
  { id:'r3', spotId:'s2', author:'Ananya K.', rating:5, text:'Valet was quick, wallet payment is super convenient.', date:'2026-12-15', helpful:9 },
  { id:'r4', spotId:'s4', author:'Vikram D.', rating:4, text:'Huge lot, always find a spot near office. Good monthly value.', date:'2026-12-10', helpful:11 },
  { id:'r5', spotId:'s7', author:'Meera J.', rating:5, text:'Shaded, safe, and the QR entry actually worked first try.', date:'2026-12-16', helpful:8 },
  { id:'r6', spotId:'s9', author:'Arun P.', rating:4, text:'Best option near Majestic. Huge, follow zone signs.', date:'2026-12-11', helpful:17 },
]

export const seedNotices: Notice[] = [
  { id:'n1', icon:'🎉', title:'Welcome to ParkEasy Pro', body:'You earned 100 loyalty points. 100 points = ₹10 off.', date:'2026-12-20', read:false },
  { id:'n2', icon:'⚡', title:'EV charging live', body:'MG Road and Koramangala now support EV Car bookings.', date:'2026-12-19', read:false },
]

export const available = (s: Spot) => Math.max(0, s.totalSlots - s.bookedSlots - (s.blockedSlots || 0))
export const occupancy = (s: Spot) => s.totalSlots ? Math.round((s.bookedSlots / s.totalSlots) * 100) : 0
export const bookingCost = (pricePerHour: number, hours: number) => Math.round(pricePerHour * hours)
export const refundFor = (amount: number, hoursBeforeStart: number) =>
  hoursBeforeStart >= 2 ? amount : hoursBeforeStart > 0 ? Math.round(amount * 0.5) : 0

/** Dynamic pricing: peak hours + high occupancy surge, low-demand discount. */
export function dynamicPrice(s: Spot, startHour: number, vehicle: VehicleType = 'Car') {
  const occ = occupancy(s)
  const peak = (startHour >= 8 && startHour <= 11) || (startHour >= 17 && startHour <= 20)
  const night = startHour >= 23 || startHour < 5
  let multiplier = 1, reason = 'Standard rate'
  if (occ >= 90) { multiplier += 0.4; reason = 'High demand surge' }
  else if (occ >= 75) { multiplier += 0.2; reason = 'Busy — demand pricing' }
  else if (occ <= 35) { multiplier -= 0.15; reason = 'Low-demand discount' }
  if (peak) { multiplier += 0.25; reason += ' · peak hour' }
  if (night) { multiplier -= 0.2; reason += ' · night discount' }
  multiplier = Math.max(0.5, Math.round(multiplier * 100) / 100)
  const perHour = Math.max(5, Math.round(s.pricePerHour * multiplier * vehicleMultiplier(vehicle)))
  return { perHour, multiplier, reason, peak }
}

export function priceQuote(s: Spot, startHour: number, hours: number, vehicle: VehicleType, pointsToRedeem = 0) {
  const dyn = dynamicPrice(s, startHour, vehicle)
  const baseAmount = dyn.perHour * hours
  const longStay = hours >= 8 ? Math.round(baseAmount * 0.15) : hours >= 4 ? Math.round(baseAmount * 0.08) : 0
  const pointsDiscount = Math.min(Math.floor(pointsToRedeem / 100) * 10, Math.max(0, baseAmount - longStay - 10))
  const discount = longStay + pointsDiscount
  const amount = Math.max(10, baseAmount - discount)
  return { ...dyn, baseAmount, longStay, pointsDiscount, discount, amount, pointsEarned: Math.floor(amount / 10) }
}

export const loyaltyTier = (points: number) =>
  points >= 2000 ? { name: 'Platinum', icon: '💎', next: null as number | null }
  : points >= 1000 ? { name: 'Gold', icon: '🥇', next: 2000 }
  : points >= 400 ? { name: 'Silver', icon: '🥈', next: 1000 }
  : { name: 'Bronze', icon: '🥉', next: 400 }

export interface Filters { type?: string; amenity?: string; vehicle?: VehicleType | ''; minRating?: number; favouritesOnly?: boolean; favourites?: string[]; zone?: string }
export function searchSpots(spots: Spot[], q: string, maxPrice: number, onlyAvailable: boolean, sort: string, f: Filters = {}): Spot[] {
  const needle = q.trim().toLowerCase()
  let out = spots.filter(s =>
    (!needle || `${s.name} ${s.area} ${s.city} ${s.address} ${s.zone} ${s.amenities.join(' ')}`.toLowerCase().includes(needle)) &&
    s.pricePerHour <= maxPrice && (!onlyAvailable || available(s) > 0) &&
    (!f.type || s.type === f.type) && (!f.zone || s.zone === f.zone) &&
    (!f.amenity || s.amenities.includes(f.amenity)) &&
    (!f.vehicle || s.vehicles.includes(f.vehicle)) &&
    (!f.minRating || s.rating >= f.minRating) &&
    (!f.favouritesOnly || (f.favourites || []).includes(s.id)))
  const by: Record<string, (a: Spot, b: Spot) => number> = {
    price: (a,b)=>a.pricePerHour-b.pricePerHour, rating: (a,b)=>b.rating-a.rating,
    distance: (a,b)=>a.distanceKm-b.distanceKm, availability: (a,b)=>available(b)-available(a),
    value: (a,b)=>(b.rating/b.pricePerHour)-(a.rating/a.pricePerHour),
  }
  return [...out].sort(by[sort] || by.distance)
}

export function suggestions(spots: Spot[], q: string): string[] {
  const needle = q.trim().toLowerCase(); if (!needle) return []
  const pool = [...new Set(spots.flatMap(s => [s.area, s.name, s.zone, ...s.amenities]))]
  return pool.filter(x => x.toLowerCase().includes(needle) && x.toLowerCase() !== needle).slice(0, 6)
}

export const bookingCode = (seed: string) => {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return 'PE-' + h.toString(36).toUpperCase().padStart(6, '0').slice(0, 6)
}
/** Deterministic QR-like 21x21 pattern from a booking code (visual pass, not a scannable QR). */
export function qrPattern(code: string): boolean[] {
  let h = 2166136261; const cells: boolean[] = []
  const rnd = () => { h ^= h << 13; h ^= h >> 17; h ^= h << 5; h >>>= 0; return h / 4294967295 }
  for (const c of code) h = (h * 33 + c.charCodeAt(0)) >>> 0
  for (let i = 0; i < 21 * 21; i++) {
    const x = i % 21, y = Math.floor(i / 21)
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
    if (finder) {
      const lx = x > 13 ? x - 14 : x, ly = y > 13 ? y - 14 : y
      cells.push(lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4))
    } else cells.push(rnd() > 0.52)
  }
  return cells
}
export const assignSlot = (s: Spot, existing: Booking[]) =>
  `${s.zone.slice(0,1)}${1 + (existing.filter(b=>b.spotId===s.id && b.status==='confirmed').length % 4)}-${String(s.bookedSlots + 1).padStart(3,'0')}`

export function analytics(spots: Spot[], bookings: Booking[]) {
  const confirmed = bookings.filter(b=>b.status==='confirmed' || b.status==='completed')
  const byDay: Record<string, number> = {}, byHour = Array(24).fill(0)
  confirmed.forEach(b => { byDay[b.date] = (byDay[b.date]||0)+b.amount; byHour[b.startHour]++ })
  return {
    totalSpots: spots.length,
    totalSlots: spots.reduce((a,s)=>a+s.totalSlots,0),
    occupied: spots.reduce((a,s)=>a+s.bookedSlots,0),
    occupancyPct: spots.length ? Math.round(spots.reduce((a,s)=>a+s.bookedSlots,0)/Math.max(1,spots.reduce((a,s)=>a+s.totalSlots,0))*100) : 0,
    bookings: confirmed.length,
    earnings: confirmed.reduce((a,b)=>a+b.amount,0),
    cancelled: bookings.filter(b=>b.status==='cancelled').length,
    avgRating: spots.length ? Math.round(spots.reduce((a,s)=>a+s.rating,0)/spots.length*10)/10 : 0,
    evSpots: spots.filter(s=>s.amenities.includes('EV charging')).length,
    byDay: Object.entries(byDay).sort().slice(-7).map(([date,amount])=>({date,amount})),
    byHour,
    topSpot: [...spots].sort((a,b)=>occupancy(b)-occupancy(a))[0]?.name || '—',
  }
}
export const ratingBreakdown = (reviews: Review[], spotId: string) =>
  [5,4,3,2,1].map(star => ({ star, count: reviews.filter(r=>r.spotId===spotId && r.rating===star).length }))
export const uid = () => Math.random().toString(36).slice(2,9)
export const inr = (n:number) => '₹' + n.toLocaleString('en-IN')
/** Merge saved spots with new seed fields so old localStorage data upgrades cleanly. */
export const upgradeSpots = (saved: Spot[]): Spot[] =>
  seedSpots.map(seed => ({ ...seed, ...(saved.find(s=>s.id===seed.id) || {}), x: seed.x, y: seed.y, zone: seed.zone, vehicles: seed.vehicles, monthlyPass: seed.monthlyPass, clearanceM: seed.clearanceM }))


// ---- Auth, users, payments (local demo) ----
export type Role = 'user' | 'admin'
export type PaymentMethod = 'UPI' | 'Card' | 'Wallet'
export interface User { id: string; name: string; email: string; phone: string; vehicle: string;
  passwordHash: string; role: Role; active: boolean; wallet: number; points: number;
  favourites: string[]; createdAt: string }
export interface Payment { id: string; invoiceId: string; userId: string; userName: string;
  label: string; amount: number; method: PaymentMethod; detail: string;
  status: 'success' | 'refunded'; date: string; bookingCode?: string }

export const hashPassword = (pw: string) => { let h = 5381; for (const c of 'parkeasy:' + pw) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return 'h' + h.toString(36) }
export const seedUsers: User[] = [
  { id:'u-demo', name:'Uday Belavadi', email:'user@parkeasy.in', phone:'9876543210', vehicle:'KA 05 MN 1234',
    passwordHash: hashPassword('user123'), role:'user', active:true, wallet:500, points:100, favourites:['s1'], createdAt:'2026-12-20' },
  { id:'u-admin', name:'ParkEasy Admin', email:'admin@parkeasy.in', phone:'9000000000', vehicle:'KA 01 AB 0001',
    passwordHash: hashPassword('admin123'), role:'admin', active:true, wallet:1000, points:500, favourites:[], createdAt:'2026-12-20' },
]
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
export const validPhone = (p: string) => /^[6-9]\d{9}$/.test(p.replace(/\D/g, '').slice(-10))
export function authenticate(users: User[], email: string, password: string): User | null {
  const u = users.find(x => x.email.toLowerCase() === email.trim().toLowerCase())
  return u && u.active && u.passwordHash === hashPassword(password) ? u : null
}
export const validUpi = (v: string) => /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(v.trim())
export function validCard(num: string, expiry: string, cvv: string): boolean {
  const d = num.replace(/\D/g, ''); if (d.length < 15 || d.length > 16) return false
  let sum = 0; for (let i = 0; i < d.length; i++) { let n = +d[d.length-1-i]; if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9 } sum += n }
  const m = expiry.match(/^(\d{2})\/(\d{2})$/); if (!m || +m[1] < 1 || +m[1] > 12) return false
  const exp = new Date(2000 + +m[2], +m[1]); if (exp < new Date()) return false
  return sum % 10 === 0 && /^\d{3}$/.test(cvv)
}
export const maskCard = (num: string) => '•••• ' + num.replace(/\D/g,'').slice(-4)
export const makeOtp = (seed: string) => String(100000 + ([...seed].reduce((a,c)=>a*31+c.charCodeAt(0),7) % 900000))
export const invoiceIdFor = (seed: string) => 'INV-' + bookingCode(seed).slice(3)
export function invoiceText(p: Payment, b?: Booking): string {
  return ['ParkEasy — Tax Invoice (demo)', `Invoice: ${p.invoiceId}`, `Date: ${p.date}`,
    `Customer: ${p.userName}`, `Item: ${p.label}`, b ? `Booking: ${b.code} · ${b.spotName} · slot ${b.slot} · ${b.date} ${b.startHour}:00, ${b.hours}h` : '',
    `Payment: ${p.method} (${p.detail}) · ${p.status}`, `Amount paid: ${inr(p.amount)}`,
    'Demo payment — no real money moved.'].filter(Boolean).join('\n')
}
export const userStats = (bookings: Booking[], payments: Payment[], userId: string) => {
  const mine = bookings.filter(b => b.userId === userId)
  return { total: mine.length, upcoming: mine.filter(b=>b.status==='confirmed').length,
    spent: payments.filter(p=>p.userId===userId && p.status==='success').reduce((a,p)=>a+p.amount,0),
    refunds: payments.filter(p=>p.userId===userId && p.status==='refunded').length }
}
