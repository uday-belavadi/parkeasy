export type VehicleType = 'Car' | 'Bike' | 'EV Car' | 'SUV' | 'Van'
/** Separate slot pool + own hourly price for one vehicle type at a location. */
export interface VehicleSlotConfig { total: number; booked: number; blocked: number; pricePerHour: number }
/** Timing-based pricing: price rises by `multiplier` during morning/evening peak windows. */
export interface PeakConfig { enabled: boolean; morningStart: number; morningEnd: number;
  eveningStart: number; eveningEnd: number; multiplier: number }
export const defaultPeak = (): PeakConfig => ({ enabled: true, morningStart: 8, morningEnd: 11, eveningStart: 17, eveningEnd: 20, multiplier: 1.25 })
export interface SlotEdit { deleted?: boolean; blocked?: boolean; occupied?: boolean; label?: string;
  premiumPerHour?: number; evCharger?: boolean; covered?: boolean; cctv?: boolean; wide?: boolean; nearEntry?: boolean }
export interface SiteSettings { announcement: string; maintenance: boolean; maintenanceMessage: string; supportEmail: string }
export const defaultSettings = (): SiteSettings => ({ announcement: '', maintenance: false,
  maintenanceMessage: 'ParkEasy is under maintenance. Bookings will resume shortly.', supportEmail: 'support@parkeasy.in' })
export interface Spot {
  id: string; name: string; area: string; city: string; address: string;
  pricePerHour: number; totalSlots: number; bookedSlots: number;
  rating: number; reviews: number; amenities: string[]; type: 'Covered' | 'Open' | 'Basement';
  distanceKm: number; image: string;
  x: number; y: number; zone: string; vehicles: VehicleType[]; blockedSlots: number;
  openHour: number; closeHour: number; monthlyPass: number; clearanceM: number;
  slotConfig: Record<VehicleType, VehicleSlotConfig>; peak: PeakConfig;
  slotEdits?: Record<string, SlotEdit>;
}
export type SlotPriority = 'recommended' | 'nearest' | 'cheapest' | 'ev' | 'covered' | 'ground'
export interface ParkingSlot {
  id: string; label: string; index: number; row: number; col: number; floor: number; floorLabel: string;
  status: 'free' | 'occupied' | 'blocked'; entryDistanceM: number; premiumPerHour: number;
  nearEntry: boolean; evCharger: boolean; covered: boolean; cctv: boolean; groundFloor: boolean;
  nearLift: boolean; wide: boolean; attributes: string[]; bookedByCode?: string;
}
export interface Booking {
  userId?: string; userName?: string; paymentId?: string; paymentMethod?: PaymentMethod;
  id: string; code: string; spotId: string; spotName: string; vehicle: string; vehicleType: VehicleType;
  date: string; startHour: number; hours: number; amount: number; baseAmount: number; discount: number;
  slot: string; slotId?: string; slotPriority?: SlotPriority; slotAttributes?: string[]; slotPremiumPerHour?: number;
  status: 'confirmed' | 'cancelled' | 'completed'; createdAt: string; pointsEarned: number;
  extensions?: { hours: number; amount: number; date: string; invoiceId?: string }[];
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


export const VEHICLE_TYPES = VEHICLES.map(v => v.type)
/** Split a legacy spot's total/booked slots across its vehicle types with per-type prices. */
export function deriveSlotConfig(s: { pricePerHour: number; totalSlots: number; bookedSlots: number; blockedSlots?: number; vehicles: VehicleType[] }): Record<VehicleType, VehicleSlotConfig> {
  const shares: Record<VehicleType, number> = { Bike: .25, Car: .45, 'EV Car': .12, SUV: .12, Van: .06 }
  const supported = VEHICLE_TYPES.filter(v => s.vehicles.includes(v))
  const shareSum = supported.reduce((a, v) => a + shares[v], 0) || 1
  let assignedTotal = 0, assignedBooked = 0
  const out = {} as Record<VehicleType, VehicleSlotConfig>
  VEHICLE_TYPES.forEach((v, i) => {
    if (!supported.includes(v)) { out[v] = { total: 0, booked: 0, blocked: 0, pricePerHour: Math.max(5, Math.round(s.pricePerHour * vehicleMultiplier(v))) }; return }
    const last = supported[supported.length - 1] === v
    const total = last ? Math.max(0, s.totalSlots - assignedTotal) : Math.round(s.totalSlots * shares[v] / shareSum)
    const booked = last ? Math.min(total, Math.max(0, s.bookedSlots - assignedBooked)) : Math.min(total, Math.round(s.bookedSlots * shares[v] / shareSum))
    assignedTotal += total; assignedBooked += booked
    out[v] = { total, booked, blocked: i === 0 ? Math.min(total - booked, s.blockedSlots || 0) : 0,
      pricePerHour: Math.max(5, Math.round(s.pricePerHour * vehicleMultiplier(v))) }
  })
  return out
}
/** Recompute legacy totals/vehicle list/base price from per-vehicle config (single source of truth). */
export function syncSpot(s: Spot): Spot {
  const cfg = s.slotConfig
  const vehicles = VEHICLE_TYPES.filter(v => cfg[v].total > 0)
  const carPrice = cfg.Car.total > 0 ? cfg.Car.pricePerHour
    : Math.min(...vehicles.map(v => cfg[v].pricePerHour), s.pricePerHour)
  return { ...s, vehicles: vehicles.length ? vehicles : s.vehicles,
    totalSlots: VEHICLE_TYPES.reduce((a, v) => a + cfg[v].total, 0),
    bookedSlots: VEHICLE_TYPES.reduce((a, v) => a + cfg[v].booked, 0),
    blockedSlots: VEHICLE_TYPES.reduce((a, v) => a + cfg[v].blocked, 0),
    pricePerHour: carPrice }
}
/** Fill slotConfig/peak on seed or old saved spots. */
export function ensureSpotConfig(s: Spot): Spot {
  const slotConfig = s.slotConfig && VEHICLE_TYPES.every(v => s.slotConfig[v])
    ? Object.fromEntries(VEHICLE_TYPES.map(v => [v, Object.assign({ total: 0, booked: 0, blocked: 0, pricePerHour: 10 }, s.slotConfig[v])])) as Record<VehicleType, VehicleSlotConfig>
    : deriveSlotConfig(s)
  return syncSpot({ ...s, slotConfig, peak: { ...defaultPeak(), ...(s.peak || {}) } })
}
export const vehicleSlots = (s: Spot, v: VehicleType): VehicleSlotConfig =>
  (s.slotConfig && s.slotConfig[v]) || deriveSlotConfig(s)[v]
export const vehicleAvailable = (s: Spot, v: VehicleType) => {
  const c = vehicleSlots(s, v); return Math.max(0, c.total - c.booked - c.blocked)
}
export const vehicleOccupancy = (s: Spot, v: VehicleType) => {
  const c = vehicleSlots(s, v); return c.total ? Math.round(c.booked / c.total * 100) : 0
}
export const vehicleBasePrice = (s: Spot, v: VehicleType) => vehicleSlots(s, v).pricePerHour
export const isPeakHour = (s: Spot, hour: number) => {
  const pk = s.peak || defaultPeak(); if (!pk.enabled) return false
  const inWin = (a: number, b: number) => a <= b ? hour >= a && hour <= b : hour >= a || hour <= b
  return inWin(pk.morningStart, pk.morningEnd) || inWin(pk.eveningStart, pk.eveningEnd)
}
export const peakLabel = (s: Spot) => {
  const pk = s.peak || defaultPeak()
  return pk.enabled ? `🔥 Peak ${pk.morningStart}:00–${pk.morningEnd}:00 & ${pk.eveningStart}:00–${pk.eveningEnd}:00 · ×${pk.multiplier}` : 'No peak pricing'
}
/** Admin: create a new location with per-vehicle slots/prices + peak timing. */
export interface NewLocationInput { name: string; area: string; address: string; zone: string;
  type: Spot['type']; amenities: string[]; image?: string; distanceKm?: number; monthlyPass?: number;
  x?: number; y?: number; slotConfig: Record<VehicleType, VehicleSlotConfig>; peak: PeakConfig }
export function createSpot(input: NewLocationInput, id: string): Spot {
  return syncSpot({ id, name: input.name.trim(), area: input.area.trim() || input.name.trim(),
    city: 'Bengaluru', address: input.address.trim(), pricePerHour: 0, totalSlots: 0, bookedSlots: 0,
    rating: 0, reviews: 0, amenities: input.amenities, type: input.type,
    distanceKm: input.distanceKm ?? 2, image: input.image || '🅿️', x: input.x ?? 50, y: input.y ?? 50,
    zone: input.zone || 'Central', vehicles: [], blockedSlots: 0, openHour: 0, closeHour: 24,
    monthlyPass: input.monthlyPass ?? 2500, clearanceM: 2.4,
    slotConfig: input.slotConfig, peak: input.peak })
}
/** Admin: edit one vehicle type's slots/price at a location (clamped to sane values). */
export function updateVehicleSlots(s: Spot, v: VehicleType, patch: Partial<VehicleSlotConfig>): Spot {
  const cur = vehicleSlots(s, v)
  const total = Math.max(0, Math.min(1000, Math.round(patch.total ?? cur.total)))
  const booked = Math.max(0, Math.min(total, Math.round(patch.booked ?? cur.booked)))
  const blocked = Math.max(0, Math.min(total - booked, Math.round(patch.blocked ?? cur.blocked)))
  const pricePerHour = Math.max(5, Math.min(500, Math.round(patch.pricePerHour ?? cur.pricePerHour)))
  return syncSpot({ ...ensureSpotConfig(s), slotConfig: { ...ensureSpotConfig(s).slotConfig, [v]: { total, booked, blocked, pricePerHour } } })
}

const base = { city: 'Bengaluru', blockedSlots: 0, openHour: 0, closeHour: 24, clearanceM: 2.1 }
const rawSeedSpots = [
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
export const seedSpots: Spot[] = (rawSeedSpots as Spot[]).map(ensureSpotConfig)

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

/** Dynamic pricing: per-vehicle base price, timing (peak-window) increase, occupancy surge/discount.
 * Same calculation is shown to user in search/booking and to admin in locations list. */
export function dynamicPrice(s: Spot, startHour: number, vehicle: VehicleType = 'Car') {
  const occ = vehicleSlots(s, vehicle).total ? vehicleOccupancy(s, vehicle) : occupancy(s)
  const peak = isPeakHour(s, startHour)
  const night = startHour >= 23 || startHour < 5
  const basePerHour = vehicleBasePrice(s, vehicle)
  let multiplier = 1, reason = 'Standard rate'
  if (occ >= 90) { multiplier += 0.4; reason = 'High demand surge' }
  else if (occ >= 75) { multiplier += 0.2; reason = 'Busy — demand pricing' }
  else if (occ <= 35) { multiplier -= 0.15; reason = 'Low-demand discount' }
  if (peak) { multiplier += ((s.peak?.multiplier ?? 1.25) - 1); reason += ` · 🔥 peak timing ×${s.peak?.multiplier ?? 1.25}` }
  if (night && !peak) { multiplier -= 0.2; reason += ' · night discount' }
  multiplier = Math.max(0.5, Math.round(multiplier * 100) / 100)
  const perHour = Math.max(5, Math.round(basePerHour * multiplier))
  return { perHour, multiplier, reason, peak, basePerHour }
}

export function priceQuote(s: Spot, startHour: number, hours: number, vehicle: VehicleType, pointsToRedeem = 0, slotPremiumPerHour = 0) {
  const dyn0 = dynamicPrice(s, startHour, vehicle)
  const dyn = { ...dyn0, perHour: Math.max(5, dyn0.perHour + slotPremiumPerHour), slotPremiumPerHour }
  const baseAmount = dyn.perHour * hours
  const longStay = hours >= 8 ? Math.round(baseAmount * 0.15) : hours >= 4 ? Math.round(baseAmount * 0.08) : 0
  const pointsDiscount = Math.min(Math.floor(pointsToRedeem / 100) * 10, Math.max(0, baseAmount - longStay - 10))
  const discount = longStay + pointsDiscount
  const amount = Math.max(10, baseAmount - discount)
  return { ...dyn, baseAmount, longStay, pointsDiscount, discount, amount, pointsEarned: Math.floor(amount / 10) }
}

export const EXTEND_OPTIONS = [1, 2, 4] as const
export const bookingStart = (b: Booking) => new Date(`${b.date}T${String(b.startHour).padStart(2,'0')}:00:00`)
export const bookingEnd = (b: Booking) => new Date(bookingStart(b).getTime() + b.hours * 36e5)
/** Quote extending a booking: each added hour priced at that hour's vehicle/peak rate.
 * Availability: the same slot is kept, so no *extra* slot is needed — but extension is
 * refused if other confirmed bookings already fill the vehicle pool in the added window,
 * if the pool was removed/blocked out, or if the booking has ended / isn't confirmed. */
export function extensionQuote(s: Spot, b: Booking, extraHours: number, allBookings: Booking[] = [], now = new Date()) {
  const end = bookingEnd(b)
  const newEnd = new Date(end.getTime() + extraHours * 36e5)
  const cfg = vehicleSlots(s, b.vehicleType)
  const capacity = Math.max(0, cfg.total - cfg.blocked)
  const overlapping = allBookings.filter(x => x.id !== b.id && x.spotId === b.spotId && x.vehicleType === b.vehicleType
    && x.status === 'confirmed' && bookingStart(x) < newEnd && bookingEnd(x) > end).length
  const freeInWindow = Math.max(0, capacity - overlapping)
  const breakdown = Array.from({ length: extraHours }, (_, i) => {
    const at = new Date(end.getTime() + i * 36e5)
    const d = dynamicPrice(s, at.getHours(), b.vehicleType)
    return { hour: at.getHours(), date: at.toISOString().slice(0,10), perHour: Math.max(5, d.perHour + (b.slotPremiumPerHour || 0)), peak: d.peak, reason: d.reason }
  })
  const amount = breakdown.reduce((a, x) => a + x.perHour, 0)
  let ok = true, reason = `${b.vehicleType} slot ${b.slot} kept · ${freeInWindow} of ${capacity} ${b.vehicleType} slots free in the extended window`
  if (!EXTEND_OPTIONS.includes(extraHours as 1|2|4)) { ok = false; reason = 'Choose 1, 2 or 4 hours' }
  else if (b.status !== 'confirmed') { ok = false; reason = 'Only confirmed bookings can be extended' }
  else if (end <= now) { ok = false; reason = 'This booking has already ended — book a new slot' }
  else if (cfg.total <= 0) { ok = false; reason = `${s.name} no longer offers ${b.vehicleType} slots` }
  else if (capacity <= 0) { ok = false; reason = `All ${b.vehicleType} slots are blocked for maintenance` }
  else if (overlapping >= capacity) { ok = false; reason = `${b.vehicleType} slots are fully booked in that window — extension unavailable` }
  return { ok, reason, extraHours, amount, breakdown, currentEnd: end, newEnd,
    newHours: b.hours + extraHours, pointsEarned: Math.floor(amount / 10),
    freeInWindow, capacity, overlapping }
}
export type ExtensionQuote = ReturnType<typeof extensionQuote>
export function applyExtension(b: Booking, q: ExtensionQuote, invoiceId?: string, date = new Date().toISOString().slice(0,10)): Booking {
  if (!q.ok) return b
  return { ...b, hours: q.newHours, amount: b.amount + q.amount,
    pointsEarned: b.pointsEarned + q.pointsEarned,
    extensions: [...(b.extensions || []), { hours: q.extraHours, amount: q.amount, date, invoiceId }] }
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
    (f.vehicle ? vehicleBasePrice(s, f.vehicle) : Math.min(...s.vehicles.map(v => vehicleBasePrice(s, v)), s.pricePerHour)) <= maxPrice &&
    (!onlyAvailable || (f.vehicle ? vehicleAvailable(s, f.vehicle) > 0 : available(s) > 0)) &&
    (!f.type || s.type === f.type) && (!f.zone || s.zone === f.zone) &&
    (!f.amenity || s.amenities.includes(f.amenity)) &&
    (!f.vehicle || vehicleSlots(s, f.vehicle).total > 0) &&
    (!f.minRating || s.rating >= f.minRating) &&
    (!f.favouritesOnly || (f.favourites || []).includes(s.id)))
  const by: Record<string, (a: Spot, b: Spot) => number> = {
    price: (a,b)=>(f.vehicle?vehicleBasePrice(a,f.vehicle):a.pricePerHour)-(f.vehicle?vehicleBasePrice(b,f.vehicle):b.pricePerHour), rating: (a,b)=>b.rating-a.rating,
    distance: (a,b)=>a.distanceKm-b.distanceKm, availability: (a,b)=>available(b)-available(a),
    value: (a,b)=>(b.rating/(f.vehicle?vehicleBasePrice(b,f.vehicle):b.pricePerHour))-(a.rating/(f.vehicle?vehicleBasePrice(a,f.vehicle):a.pricePerHour)),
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

export const SLOT_PRIORITIES: { id: SlotPriority; label: string; icon: string; hint: string }[] = [
  { id: 'recommended', label: 'Recommended', icon: '⭐', hint: 'Best balance of distance, features & price' },
  { id: 'nearest', label: 'Nearest entry', icon: '🚪', hint: 'Shortest walk to the entry' },
  { id: 'cheapest', label: 'Cheapest', icon: '💸', hint: 'Lowest slot price per hour' },
  { id: 'ev', label: 'EV charger', icon: '⚡', hint: 'Slot with EV charging point' },
  { id: 'covered', label: 'Covered', icon: '☂️', hint: 'Covered / shaded slot' },
  { id: 'ground', label: 'Ground floor', icon: '🏁', hint: 'No ramps — ground floor only' },
]
export const slotPriorityLabel = (p?: SlotPriority) => SLOT_PRIORITIES.find(x => x.id === p)?.label || 'Recommended'
const slotHash = (seed: string) => { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }
/** Individual selectable slots for one location + vehicle pool.
 * Occupied/blocked counts come from the admin pool config; slots already chosen by
 * confirmed bookings overlapping the requested window are always shown occupied,
 * and the remaining occupied/blocked slots are spread deterministically. */
export function slotLayout(s: Spot, vehicle: VehicleType, bookings: Booking[] = [],
  window?: { date: string; startHour: number; hours: number }): ParkingSlot[] {
  const cfg = vehicleSlots(s, vehicle)
  const cols = 10, perFloor = 40
  const prefix = vehicle === 'EV Car' ? 'EV' : vehicle.slice(0, 1).toUpperCase()
  const winStart = window ? new Date(`${window.date}T${String(window.startHour).padStart(2,'0')}:00:00`) : null
  const winEnd = winStart && window ? new Date(winStart.getTime() + window.hours * 36e5) : null
  const chosen = new Map<string, string>()
  bookings.filter(b => b.spotId === s.id && b.vehicleType === vehicle && b.status === 'confirmed' && b.slotId
    && (!winStart || !winEnd || (bookingStart(b) < winEnd && bookingEnd(b) > winStart)))
    .forEach(b => chosen.set(b.slotId!, b.code))
  const edits = s.slotEdits || {}
  const deletedCount = Object.entries(edits).filter(([id, e]) => e.deleted && id.startsWith(`${s.id}:${vehicle}:`)).length
  const rawAll = Array.from({ length: cfg.total + deletedCount }, (_, i) => {
    const row = Math.floor(i / cols), col = i % cols
    const floor = Math.floor(i / perFloor)
    const floorLabel = floor === 0 ? 'G' : String(floor)
    const entryDistanceM = 8 + (row % 4) * 9 + col * 3 + floor * 35
    const nearEntry = entryDistanceM <= 30
    const evCharger = vehicle === 'EV Car' ? i % 2 === 0 : s.amenities.includes('EV charging') && i % 6 === 0
    const covered = s.type !== 'Open' || i % 5 === 0
    const cctv = s.amenities.includes('CCTV') && i % 3 !== 2
    const nearLift = col <= 1 || col >= 8
    const wide = i % 9 === 0
    const premiumPerHour = (nearEntry ? 5 : entryDistanceM > 70 ? -5 : 0)
      + (evCharger && vehicle !== 'EV Car' ? 5 : 0) + (covered && s.type === 'Open' ? 3 : 0)
      + (floor === 0 ? 2 : floor >= 2 ? -3 : 0) + (wide ? 3 : 0)
    const attributes = [
      nearEntry ? '🚪 Near entry' : `🚶 ${entryDistanceM}m to entry`,
      floor === 0 ? '🏁 Ground floor' : `🛗 Floor ${floor}`,
      ...(evCharger ? ['⚡ EV charger'] : []), ...(covered ? ['☂️ Covered'] : ['☀️ Open']),
      ...(cctv ? ['📹 CCTV'] : []), ...(nearLift ? ['🛗 Near lift/exit'] : []), ...(wide ? ['↔️ Wide slot'] : []),
    ]
    const id = `${s.id}:${vehicle}:${i}`, ed = edits[id] || {}
    const attrs = [
      (ed.nearEntry ?? nearEntry) ? '🚪 Near entry' : `🚶 ${entryDistanceM}m to entry`,
      floor === 0 ? '🏁 Ground floor' : `🛗 Floor ${floor}`,
      ...((ed.evCharger ?? evCharger) ? ['⚡ EV charger'] : []),
      ...((ed.covered ?? covered) ? ['☂️ Covered'] : ['☀️ Open']),
      ...((ed.cctv ?? cctv) ? ['📹 CCTV'] : []), ...(nearLift ? ['🛗 Near lift/exit'] : []),
      ...((ed.wide ?? wide) ? ['↔️ Wide slot'] : []),
    ]
    return { id, label: ed.label || `${prefix}${s.zone.slice(0,1).toUpperCase()}-${floorLabel}-${String(i + 1).padStart(3,'0')}`,
      index: i, row, col, floor, floorLabel, entryDistanceM,
      premiumPerHour: ed.premiumPerHour ?? premiumPerHour,
      nearEntry: ed.nearEntry ?? nearEntry, evCharger: ed.evCharger ?? evCharger,
      covered: ed.covered ?? covered, cctv: ed.cctv ?? cctv,
      groundFloor: floor === 0, nearLift, wide: ed.wide ?? wide, attributes: attrs }
  })
  const raw = rawAll.filter(x => !edits[x.id]?.deleted)
  const occupied = new Set(raw.filter(x => chosen.has(x.id) || edits[x.id]?.occupied).map(x => x.id))
  const byRank = [...raw].sort((a, b) => slotHash(a.id) - slotHash(b.id))
  for (const x of byRank) { if (occupied.size >= Math.min(cfg.total, cfg.booked)) break; occupied.add(x.id) }
  const blocked = new Set<string>(raw.filter(x => edits[x.id]?.blocked && !occupied.has(x.id)).map(x => x.id))
  for (const x of [...byRank].reverse()) {
    if (blocked.size >= cfg.blocked) break
    if (!occupied.has(x.id)) blocked.add(x.id)
  }
  return raw.map(x => ({ ...x, bookedByCode: chosen.get(x.id),
    status: occupied.has(x.id) ? 'occupied' as const : blocked.has(x.id) ? 'blocked' as const : 'free' as const }))
}
export const slotMatchesPriority = (slot: ParkingSlot, p: SlotPriority): boolean =>
  p === 'ev' ? slot.evCharger : p === 'covered' ? slot.covered : p === 'ground' ? slot.groundFloor
  : p === 'nearest' ? slot.nearEntry : p === 'cheapest' ? slot.premiumPerHour <= 0 : true
export function slotScore(slot: ParkingSlot, p: SlotPriority): number {
  if (slot.status !== 'free') return -Infinity
  const features = (slot.evCharger ? 18 : 0) + (slot.covered ? 12 : 0) + (slot.cctv ? 8 : 0)
    + (slot.groundFloor ? 10 : 0) + (slot.nearLift ? 5 : 0) + (slot.wide ? 4 : 0)
  switch (p) {
    case 'nearest': return 1000 - slot.entryDistanceM * 5 - slot.premiumPerHour
    case 'cheapest': return 1000 - slot.premiumPerHour * 40 - slot.entryDistanceM
    case 'ev': return (slot.evCharger ? 1000 : 0) + features - slot.entryDistanceM - slot.premiumPerHour * 4
    case 'covered': return (slot.covered ? 1000 : 0) + features - slot.entryDistanceM - slot.premiumPerHour * 4
    case 'ground': return (slot.groundFloor ? 1000 : 0) + features - slot.entryDistanceM - slot.premiumPerHour * 4
    default: return features * 3 - slot.entryDistanceM * 1.5 - slot.premiumPerHour * 6
  }
}
/** Best free slot for a priority. For hard priorities (EV/covered/ground) returns
 * null when no free slot matches, so the UI can say so instead of faking it. */
export function recommendSlot(slots: ParkingSlot[], p: SlotPriority = 'recommended'): ParkingSlot | null {
  const free = slots.filter(x => x.status === 'free')
  const pool = (p === 'ev' || p === 'covered' || p === 'ground') ? free.filter(x => slotMatchesPriority(x, p)) : free
  if (!pool.length) return null
  return [...pool].sort((a, b) => slotScore(b, p) - slotScore(a, p) || a.index - b.index)[0]
}
export const assignSlot = (s: Spot, existing: Booking[], vehicle: VehicleType = 'Car') =>
  recommendSlot(slotLayout(s, vehicle, existing), 'recommended')?.label
  || `${vehicle === 'EV Car' ? 'EV' : vehicle.slice(0,1).toUpperCase()}${s.zone.slice(0,1)}G-${String(vehicleSlots(s, vehicle).booked + 1).padStart(3,'0')}`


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
    byVehicle: VEHICLE_TYPES.map(v => ({ vehicle: v,
      total: spots.reduce((a,s)=>a+vehicleSlots(s,v).total,0),
      booked: spots.reduce((a,s)=>a+vehicleSlots(s,v).booked,0),
      free: spots.reduce((a,s)=>a+vehicleAvailable(s,v),0) })),
  }
}
export const ratingBreakdown = (reviews: Review[], spotId: string) =>
  [5,4,3,2,1].map(star => ({ star, count: reviews.filter(r=>r.spotId===spotId && r.rating===star).length }))
export const uid = () => Math.random().toString(36).slice(2,9)
export const inr = (n:number) => '₹' + n.toLocaleString('en-IN')
/** Merge saved spots with seeds; admin-added locations are kept, per-vehicle config filled in. */
export const upgradeSpots = (saved: Spot[]): Spot[] => {
  const merged = seedSpots.map(seed => {
    const s = saved.find(x => x.id === seed.id)
    if (!s) return seed
    const merged = { ...seed, ...s, x: seed.x, y: seed.y } as Spot
    if (!s.slotConfig) delete (merged as Partial<Spot>).slotConfig
    if (!s.peak) delete (merged as Partial<Spot>).peak
    return ensureSpotConfig(merged)
  })
  const custom = saved.filter(s => !seedSpots.some(seed => seed.id === s.id)).map(ensureSpotConfig)
  return [...merged, ...custom]
}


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
    `Customer: ${p.userName}`, `Item: ${p.label}`, b ? `Booking: ${b.code} · ${b.spotName} · slot ${b.slot}${b.slotAttributes?.length ? ` (${b.slotAttributes.join(', ')})` : ''}${b.slotPriority ? ` · priority: ${slotPriorityLabel(b.slotPriority)}` : ''} · ${b.date} ${b.startHour}:00, ${b.hours}h` : '',
    `Payment: ${p.method} (${p.detail}) · ${p.status}`, `Amount paid: ${inr(p.amount)}`,
    'Demo payment — no real money moved.'].filter(Boolean).join('\n')
}
export const userStats = (bookings: Booking[], payments: Payment[], userId: string) => {
  const mine = bookings.filter(b => b.userId === userId)
  return { total: mine.length, upcoming: mine.filter(b=>b.status==='confirmed').length,
    spent: payments.filter(p=>p.userId===userId && p.status==='success').reduce((a,p)=>a+p.amount,0),
    refunds: payments.filter(p=>p.userId===userId && p.status==='refunded').length }
}

/** Next raw slot index for admin "add slot in empty space" (accounts for deleted slots). */
export const nextSlotIndex = (s: Spot, vehicle: VehicleType) => {
  const deleted = Object.entries(s.slotEdits || {})
    .filter(([id, e]) => e.deleted && id.startsWith(`${s.id}:${vehicle}:`)).length
  return vehicleSlots(s, vehicle).total + deleted
}
export const slotIdFor = (s: Spot, vehicle: VehicleType, index: number) => `${s.id}:${vehicle}:${index}`
/** Admin: store an edit (attributes/price/label/status/delete) for one slot. */
export function applySlotEdit(s: Spot, slotId: string, edit: SlotEdit): Spot {
  return { ...s, slotEdits: { ...(s.slotEdits || {}), [slotId]: { ...(s.slotEdits?.[slotId] || {}), ...edit } } }
}
