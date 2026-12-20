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
  slotEdits?: Record<string, SlotEdit>; ownerId?: string; ownerName?: string;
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
  recurrence?: Recurrence; seriesId?: string; addOns?: BookingAddOns;
}
export type Recurrence = 'once' | 'daily' | 'weekdays'
export interface BookingAddOns { valet: boolean; carWash: boolean; evKwh: number;
  evPricePerKwh: number; valetAmount: number; carWashAmount: number; evAmount: number; total: number }
export interface ChatMessage { id: string; from: 'user' | 'bot'; text: string; date: string; userId?: string }
export interface Review { id: string; spotId: string; author: string; rating: number; text: string; date: string; helpful: number }
export interface Txn { id: string; label: string; amount: number; date: string; userId?: string; method?: PaymentMethod; status?: 'success'|'refunded'|'pending'; invoiceId?: string }
export interface Notice { id: string; icon: string; title: string; body: string; date: string; read: boolean; userId?: string }
/** Local calendar date (YYYY-MM-DD) — avoids UTC shifting the day in IST. */
export const localDateString = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
export interface MonthlyPass { id: string; code: string; userId: string; userName: string; spotId: string;
  spotName: string; vehicle: string; vehicleType: VehicleType; startDate: string; validUntil: string;
  amount: number; status: 'active' | 'expired' | 'cancelled'; paymentId?: string }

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
  const peak = { ...defaultPeak(), ...(s.peak || {}) }; peak.multiplier = Math.min(3, Math.max(1, Number.isFinite(peak.multiplier) ? peak.multiplier : 1.25))
  return syncSpot({ ...s, slotConfig, peak })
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
  const inWin = (a: number, b: number) => a === b ? false : a < b ? hour >= a && hour < b : hour >= a || hour < b
  return inWin(pk.morningStart, pk.morningEnd) || inWin(pk.eveningStart, pk.eveningEnd)
}
export const peakLabel = (s: Spot) => {
  const pk = s.peak || defaultPeak()
  return pk.enabled ? `🔥 Peak ${pk.morningStart}:00–${pk.morningEnd}:00 & ${pk.eveningStart}:00–${pk.eveningEnd}:00 · ×${pk.multiplier}` : 'No peak pricing'
}
/** Admin: create a new location with per-vehicle slots/prices + peak timing. */
export interface NewLocationInput { name: string; area: string; address: string; zone: string;
  type: Spot['type']; amenities: string[]; image?: string; distanceKm?: number; monthlyPass?: number;
  x?: number; y?: number; slotConfig: Record<VehicleType, VehicleSlotConfig>; peak: PeakConfig;
  ownerId?: string; ownerName?: string }
export function createSpot(input: NewLocationInput, id: string): Spot {
  return syncSpot({ id, name: input.name.trim(), area: input.area.trim() || input.name.trim(),
    city: input.zone === 'Dharwad' ? 'Dharwad' : 'Hubballi', address: input.address.trim(), pricePerHour: 0, totalSlots: 0, bookedSlots: 0,
    rating: 0, reviews: 0, amenities: input.amenities, type: input.type,
    distanceKm: Math.max(0, Number.isFinite(input.distanceKm) ? input.distanceKm! : 2), image: input.image || '🅿️', x: Math.min(95, Math.max(5, Number.isFinite(input.x) ? input.x! : 50)), y: Math.min(95, Math.max(5, Number.isFinite(input.y) ? input.y! : 50)),
    zone: input.zone || 'Hubli', vehicles: [], blockedSlots: 0, openHour: 0, closeHour: 24,
    monthlyPass: Math.max(0, Number.isFinite(input.monthlyPass) ? input.monthlyPass! : 1500), clearanceM: 2.4,
    slotConfig: input.slotConfig, peak: input.peak, ownerId: input.ownerId, ownerName: input.ownerName })
}
/** Admin: edit one vehicle type's slots/price at a location (clamped to sane values). */
export function updateVehicleSlots(s: Spot, v: VehicleType, patch: Partial<VehicleSlotConfig>): Spot {
  const cur = vehicleSlots(s, v)
  const finite = (v: number | undefined, fallback: number) => Number.isFinite(v) ? v! : fallback
  const total = Math.max(0, Math.min(1000, Math.round(finite(patch.total, cur.total))))
  const booked = Math.max(0, Math.min(total, Math.round(finite(patch.booked, cur.booked))))
  const blocked = Math.max(0, Math.min(total - booked, Math.round(finite(patch.blocked, cur.blocked))))
  const pricePerHour = Math.max(5, Math.min(500, Math.round(finite(patch.pricePerHour, cur.pricePerHour))))
  return syncSpot({ ...ensureSpotConfig(s), slotConfig: { ...ensureSpotConfig(s).slotConfig, [v]: { total, booked, blocked, pricePerHour } } })
}

const hubli = { city: 'Hubballi', zone: 'Hubli', blockedSlots: 0, openHour: 0, closeHour: 24, clearanceM: 2.4 }
const dharwad = { city: 'Dharwad', zone: 'Dharwad', blockedSlots: 0, openHour: 0, closeHour: 24, clearanceM: 2.6 }
const rawSeedSpots = [
  // Hubballi (Hubli) — south-east half of the map
  { ...hubli, id:'s1', name:'KLE Tech Parking', area:'Vidyanagar', address:'BVB Campus, Vidyanagar, Hubballi', pricePerHour:20, totalSlots:120, bookedSlots:74, rating:4.5, reviews:186, amenities:['CCTV','EV charging','Security','Covered','Restroom'], type:'Covered', distanceKm:2.4, image:'🎓', x:62, y:58, vehicles:['Bike','Car','EV Car','SUV'], monthlyPass:1200 },
  { ...hubli, id:'s2', name:'Vidyanagar Main Road Parking', area:'Vidyanagar', address:'Vidyanagar Main Road, near KLE Tech, Hubballi', pricePerHour:15, totalSlots:80, bookedSlots:46, rating:4.2, reviews:94, amenities:['CCTV','Security','24x7'], type:'Open', distanceKm:2.8, image:'🏫', x:68, y:52, vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:900, clearanceM:3 },
  { ...hubli, id:'s3', name:'Gokul Road Parking', area:'Gokul Road', address:'Gokul Road, near KLE Hospital, Hubballi', pricePerHour:20, totalSlots:90, bookedSlots:58, rating:4.1, reviews:121, amenities:['CCTV','Security','Restroom'], type:'Open', distanceKm:3.6, image:'🏥', x:74, y:62, vehicles:['Bike','Car','SUV','Van'], monthlyPass:1100, clearanceM:3 },
  { ...hubli, id:'s4', name:'Hubli Railway Station Parking', area:'Railway Station', address:'Shree Siddharoodha Swamiji Railway Station, Hubballi', pricePerHour:25, totalSlots:220, bookedSlots:164, rating:4.0, reviews:438, amenities:['CCTV','24x7','Security','Restroom','Shuttle'], type:'Covered', distanceKm:1.2, image:'🚉', x:58, y:72, vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:1500 },
  { ...hubli, id:'s5', name:'CBT Hubli Parking', area:'CBT', address:'Central Bus Terminal (CBT), Chennamma Circle, Hubballi', pricePerHour:20, totalSlots:160, bookedSlots:160, rating:3.9, reviews:356, amenities:['CCTV','24x7','Security','Restroom'], type:'Basement', distanceKm:0.6, image:'🚌', x:54, y:66, vehicles:['Bike','Car','SUV','Van'], monthlyPass:1200, clearanceM:2.3 },
  { ...hubli, id:'s6', name:'Deshpande Nagar Parking', area:'Deshpande Nagar', address:'Deshpande Nagar Main Road, Hubballi', pricePerHour:15, totalSlots:60, bookedSlots:31, rating:4.3, reviews:67, amenities:['CCTV','Security','Covered'], type:'Covered', distanceKm:1.8, image:'🌳', x:66, y:74, vehicles:['Bike','Car','EV Car','SUV'], monthlyPass:900 },
  { ...hubli, id:'s7', name:'Akshay Colony Parking', area:'Akshay Colony', address:'Akshay Colony, near Keshwapur, Hubballi', pricePerHour:10, totalSlots:70, bookedSlots:28, rating:4.4, reviews:52, amenities:['CCTV','Security'], type:'Open', distanceKm:3.1, image:'🏘️', x:72, y:82, vehicles:['Bike','Car','SUV'], monthlyPass:700, clearanceM:3 },
  { ...hubli, id:'s8', name:'Tarihal Industrial Parking', area:'Tarihal', address:'Tarihal Industrial Area, Hubballi', pricePerHour:15, totalSlots:140, bookedSlots:126, rating:4.0, reviews:88, amenities:['CCTV','24x7','Security','Shuttle'], type:'Open', distanceKm:7.5, image:'🏭', x:88, y:88, vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:1000, clearanceM:3.2 },
  // Dharwad — north-west half of the map
  { ...dharwad, id:'s9', name:'SDMCET Parking', area:'SDMCET', address:'SDM College of Engineering & Technology, Dhavalagiri, Dharwad', pricePerHour:15, totalSlots:150, bookedSlots:92, rating:4.6, reviews:214, amenities:['CCTV','EV charging','Security','Covered','Restroom'], type:'Covered', distanceKm:3.4, image:'🎓', x:30, y:30, vehicles:['Bike','Car','EV Car','SUV'], monthlyPass:900 },
  { ...dharwad, id:'s10', name:'Jubilee Circle Parking', area:'Jubilee Circle', address:'Jubilee Circle, PB Road, Dharwad', pricePerHour:20, totalSlots:90, bookedSlots:27, rating:4.2, reviews:143, amenities:['CCTV','24x7','Security'], type:'Open', distanceKm:0.5, image:'⭕', x:24, y:42, vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:1200, clearanceM:3 },
  { ...dharwad, id:'s11', name:'Court Circle Parking', area:'Court Circle', address:'Court Circle, near District Court, Dharwad', pricePerHour:15, totalSlots:70, bookedSlots:44, rating:4.0, reviews:76, amenities:['CCTV','Security'], type:'Open', distanceKm:0.9, image:'⚖️', x:20, y:36, vehicles:['Bike','Car','SUV'], monthlyPass:900, clearanceM:3 },
  { ...dharwad, id:'s12', name:'Dharwad Railway Station Parking', area:'Railway Station', address:'Dharwad Railway Station, Station Road, Dharwad', pricePerHour:20, totalSlots:130, bookedSlots:83, rating:4.1, reviews:197, amenities:['CCTV','24x7','Security','Restroom','Shuttle'], type:'Covered', distanceKm:1.6, image:'🚉', x:16, y:48, vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:1200 },
  { ...dharwad, id:'s13', name:'Karnatak University Parking', area:'Karnatak University', address:'Karnatak University, Pavate Nagar, Dharwad', pricePerHour:10, totalSlots:180, bookedSlots:96, rating:4.4, reviews:168, amenities:['CCTV','Security','Covered'], type:'Open', distanceKm:4.2, image:'🏛️', x:36, y:18, vehicles:['Bike','Car','EV Car','SUV','Van'], monthlyPass:700, clearanceM:3 },
  { ...dharwad, id:'s14', name:'Sattur Parking', area:'Sattur', address:'Sattur Colony Main Road, Dharwad', pricePerHour:10, totalSlots:60, bookedSlots:22, rating:4.3, reviews:41, amenities:['CCTV','Security'], type:'Open', distanceKm:5.0, image:'🌿', x:40, y:38, vehicles:['Bike','Car','SUV'], monthlyPass:600, clearanceM:3 },
  { ...dharwad, id:'s15', name:'Kelgeri Parking', area:'Kelgeri', address:'Kelgeri Main Road, near Kelgeri Lake, Dharwad', pricePerHour:10, totalSlots:80, bookedSlots:35, rating:4.5, reviews:63, amenities:['CCTV','Security','EV charging'], type:'Open', distanceKm:4.6, image:'🏞️', x:10, y:24, vehicles:['Bike','Car','EV Car','SUV'], monthlyPass:600, clearanceM:3 },
  { ...dharwad, id:'s16', name:'NTTF Dharwad Parking', area:'NTTF', address:'NTTF Dharwad, near Industrial Estate, Dharwad', pricePerHour:15, totalSlots:100, bookedSlots:57, rating:4.2, reviews:79, amenities:['CCTV','Security','Covered','Shuttle'], type:'Covered', distanceKm:5.8, image:'🛠️', x:44, y:12, vehicles:['Bike','Car','SUV','Van'], monthlyPass:900 },
]
export const seedSpots: Spot[] = (rawSeedSpots as Spot[]).map(ensureSpotConfig)

export const seedReviews: Review[] = [
  { id:'r1', spotId:'s1', author:'Priya S.', rating:5, text:'Booked in under a minute, slot was ready when I arrived. EV charging worked great.', date:'2026-12-12', helpful:14 },
  { id:'r2', spotId:'s1', author:'Rahul M.', rating:4, text:'Clean and secure. Entry gets busy on weekends.', date:'2026-12-08', helpful:6 },
  { id:'r3', spotId:'s2', author:'Ananya K.', rating:5, text:'Valet was quick, wallet payment is super convenient.', date:'2026-12-15', helpful:9 },
  { id:'r4', spotId:'s4', author:'Vikram D.', rating:4, text:'Huge lot, always find a spot near office. Good monthly value.', date:'2026-12-10', helpful:11 },
  { id:'r5', spotId:'s15', author:'Meera J.', rating:5, text:'Shaded, safe, and the QR entry actually worked first try.', date:'2026-12-16', helpful:8 },
  { id:'r6', spotId:'s9', author:'Arun P.', rating:4, text:'Best option near CBT Hubli. Huge, follow zone signs.', date:'2026-12-11', helpful:17 },
]

export const seedNotices: Notice[] = [
  { id:'n1', icon:'🎉', title:'Welcome to ParkEasy Pro', body:'You earned 100 loyalty points. 100 points = ₹10 off.', date:'2026-12-20', read:false },
  { id:'n2', icon:'⚡', title:'EV charging live', body:'KLE Tech Hubli and SDMCET Dharwad now support EV Car bookings.', date:'2026-12-19', read:false },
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
    return { hour: at.getHours(), date: localDateString(at), perHour: Math.max(5, d.perHour + (b.slotPremiumPerHour || 0)), peak: d.peak, reason: d.reason }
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
export function applyExtension(b: Booking, q: ExtensionQuote, invoiceId?: string, date = localDateString()): Booking {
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
  for (const x of byRank) { if (occupied.size >= Math.min(cfg.total, cfg.booked)) break; if (!edits[x.id]?.blocked) occupied.add(x.id) }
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
    const merged = { ...seed, ...s, name: seed.name, area: seed.area, city: seed.city,
      address: seed.address, zone: seed.zone, image: seed.image, x: seed.x, y: seed.y,
      distanceKm: seed.distanceKm } as Spot
    if (!s.slotConfig) delete (merged as Partial<Spot>).slotConfig
    if (!s.peak) delete (merged as Partial<Spot>).peak
    return ensureSpotConfig(merged)
  })
  const custom = saved.filter(s => !seedSpots.some(seed => seed.id === s.id)).map(ensureSpotConfig)
  return [...merged, ...custom]
}


// ---- Auth, users, payments (local demo) ----
export type Role = 'user' | 'admin' | 'owner'
export type PaymentMethod = 'UPI' | 'Card' | 'Wallet'
export interface User { id: string; name: string; email: string; phone: string; vehicle: string; vehicles?: string[];
  passwordHash: string; role: Role; active: boolean; wallet: number; points: number;
  favourites: string[]; createdAt: string; referredBy?: string }
export interface Payment { id: string; invoiceId: string; userId: string; userName: string;
  label: string; amount: number; method: PaymentMethod; detail: string;
  status: 'success' | 'refunded' | 'partially-refunded'; date: string; bookingCode?: string; kind?: 'booking'|'topup'|'extend'|'pass' }

export const hashPassword = (pw: string) => { let h = 5381; for (const c of 'parkeasy:' + pw) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return 'h' + h.toString(36) }
export const seedUsers: User[] = [
  { id:'u-demo', name:'Uday Belavadi', email:'user@parkeasy.in', phone:'9876543210', vehicle:'KA 25 MN 1234', vehicles:['KA 25 MN 1234','KA 25 AB 2027'],
    passwordHash: hashPassword('user123'), role:'user', active:true, wallet:500, points:100, favourites:['s1'], createdAt:'2026-12-20' },
  { id:'u-admin', name:'ParkEasy Admin', email:'admin@parkeasy.in', phone:'9000000000', vehicle:'KA 25 AB 0001', vehicles:['KA 25 AB 0001'],
    passwordHash: hashPassword('admin123'), role:'admin', active:true, wallet:1000, points:500, favourites:[], createdAt:'2026-12-20' },
  { id:'u-owner', name:'Demo Parking Owner', email:'owner@parkeasy.in', phone:'9000000001', vehicle:'KA 25 CD 5555',
    vehicles:['KA 25 CD 5555'], passwordHash: hashPassword('owner123'), role:'owner', active:true, wallet:2000, points:300, favourites:[], createdAt:'2026-12-20' },
]
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
export const validPhone = (p: string) => /^[6-9]\d{9}$/.test(p.replace(/\D/g, '').replace(/^(91|0)(?=[6-9]\d{9}$)/, ''))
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
    b?.addOns?.total ? `Add-ons: ${addOnLabel(b.addOns)} · ${inr(b.addOns.total)}` : '',
    b?.recurrence && b.recurrence !== 'once' ? `Recurring: ${b.recurrence} series ${b.seriesId || ''}` : '',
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


// ---- Hubli-Dharwad helpers: directions, date/time availability, monthly pass,
// saved plates, owner earnings, photo placeholders, i18n ----
export const ZONES = ['Hubli', 'Dharwad'] as const
export const directionsUrl = (s: Spot) =>
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent(`${s.name}, ${s.address}, ${s.city}, Karnataka`)
/** Free slots for a vehicle type in a specific date/time window (confirmed
 * bookings overlapping the window occupy their exact slots). */
export function availabilityAt(s: Spot, vehicle: VehicleType, bookings: Booking[],
  date: string, startHour: number, hours: number) {
  const layout = slotLayout(s, vehicle, bookings, { date, startHour, hours })
  const free = layout.filter(x => x.status === 'free').length
  return { free, total: layout.length,
    occupied: layout.filter(x => x.status === 'occupied').length,
    blocked: layout.filter(x => x.status === 'blocked').length,
    available: free > 0 }
}
export const hourlyAvailability = (s: Spot, vehicle: VehicleType, bookings: Booking[], date: string) =>
  Array.from({ length: 24 }, (_, h) => ({ hour: h, ...availabilityAt(s, vehicle, bookings, date, h, 1),
    perHour: dynamicPrice(s, h, vehicle).perHour, peak: isPeakHour(s, h) }))
/** Monthly pass price scales with vehicle type; ~40% cheaper than paying hourly daily. */
export function monthlyPassQuote(s: Spot, vehicle: VehicleType) {
  const amount = Math.max(300, Math.round(s.monthlyPass * vehicleMultiplier(vehicle) / 50) * 50)
  const hourlyEquivalent = vehicleBasePrice(s, vehicle) * 8 * 30
  return { amount, hourlyEquivalent, savings: Math.max(0, hourlyEquivalent - amount),
    validDays: 30, perDay: Math.round(amount / 30) }
}
export const passValidUntil = (startDate: string) => {
  const d = new Date(startDate + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 30)
  return d.toISOString().slice(0, 10)
}
export const normalizePlate = (plate: string) => plate.toUpperCase().replace(/[^A-Z0-9]/g, '')
  .replace(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/, '$1 $2 $3 $4').replace(/\s+/g, ' ').trim()
export const validPlate = (plate: string) =>
  /^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{0,3}\s?\d{1,4}$/.test(plate.toUpperCase().trim())
export function addSavedPlate(plates: string[], plate: string): string[] {
  const p = normalizePlate(plate)
  if (!validPlate(p) || plates.map(normalizePlate).includes(p)) return plates
  return [...plates, p].slice(0, 5)
}
export function ownerStats(spots: Spot[], bookings: Booking[], passes: MonthlyPass[], ownerId: string) {
  const mine = spots.filter(s => s.ownerId === ownerId)
  const ids = new Set(mine.map(s => s.id))
  const myBookings = bookings.filter(b => ids.has(b.spotId) && b.status !== 'cancelled')
  const myPasses = passes.filter(p => ids.has(p.spotId) && p.status === 'active')
  const bookingEarnings = myBookings.reduce((a, b) => a + b.amount, 0)
  const passEarnings = myPasses.reduce((a, p) => a + p.amount, 0)
  return { locations: mine.length, slots: mine.reduce((a, s) => a + s.totalSlots, 0),
    freeSlots: mine.reduce((a, s) => a + available(s), 0), bookings: myBookings.length,
    passes: myPasses.length, bookingEarnings, passEarnings,
    earnings: bookingEarnings + passEarnings,
    platformFee: Math.round((bookingEarnings + passEarnings) * 0.1),
    payout: Math.round((bookingEarnings + passEarnings) * 0.9) }
}
const GRADIENTS = [
  'linear-gradient(135deg,#2563eb,#0ea5e9)', 'linear-gradient(135deg,#7c3aed,#db2777)',
  'linear-gradient(135deg,#059669,#84cc16)', 'linear-gradient(135deg,#d97706,#ef4444)',
  'linear-gradient(135deg,#0891b2,#2563eb)', 'linear-gradient(135deg,#9333ea,#2563eb)',
  'linear-gradient(135deg,#0f766e,#22c55e)', 'linear-gradient(135deg,#be123c,#f59e0b)',
]
/** Photo placeholder: deterministic gradient + emoji, no external images. */
export const spotGradient = (s: Spot) => GRADIENTS[slotHash(s.id + s.area) % GRADIENTS.length]

export type Lang = 'en' | 'kn' | 'hi'
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' }, { id: 'kn', label: 'ಕನ್ನಡ' }, { id: 'hi', label: 'हिन्दी' },
]
const STRINGS: Record<string, Record<Lang, string>> = {
  tagline: { en: 'Smart parking · Hubli–Dharwad', kn: 'ಸ್ಮಾರ್ಟ್ ಪಾರ್ಕಿಂಗ್ · ಹುಬ್ಬಳ್ಳಿ–ಧಾರವಾಡ', hi: 'स्मार्ट पार्किंग · हुबली–धारवाड़' },
  find: { en: 'Find parking', kn: 'ಪಾರ್ಕಿಂಗ್ ಹುಡುಕಿ', hi: 'पार्किंग खोजें' },
  dashboard: { en: 'Dashboard', kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', hi: 'डैशबोर्ड' },
  bookings: { en: 'Bookings', kn: 'ಬುಕಿಂಗ್‌ಗಳು', hi: 'बुकिंग' },
  payments: { en: 'Payments', kn: 'ಪಾವತಿಗಳು', hi: 'भुगतान' },
  alerts: { en: 'Alerts', kn: 'ಎಚ್ಚರಿಕೆಗಳು', hi: 'अलर्ट' },
  login: { en: 'Login / Sign up', kn: 'ಲಾಗಿನ್ / ಸೈನ್ ಅಪ್', hi: 'लॉगिन / साइन अप' },
  heroTitle: { en: 'Stop circling. Start parking.', kn: 'ಸುತ್ತಾಡುವುದನ್ನು ನಿಲ್ಲಿಸಿ. ಪಾರ್ಕ್ ಮಾಡಿ.', hi: 'चक्कर लगाना बंद करो। पार्क करो।' },
  search: { en: 'Search area, zone, amenity… e.g. SDMCET, EV charging', kn: 'ಪ್ರದೇಶ, ವಲಯ ಹುಡುಕಿ… ಉದಾ. SDMCET', hi: 'क्षेत्र, ज़ोन खोजें… जैसे SDMCET' },
  bookNow: { en: 'Book now', kn: 'ಈಗ ಬುಕ್ ಮಾಡಿ', hi: 'अभी बुक करें' },
  full: { en: 'Full', kn: 'ಭರ್ತಿ', hi: 'भरा हुआ' },
  directions: { en: 'Directions', kn: 'ದಾರಿ ತೋರಿಸಿ', hi: 'रास्ता दिखाएँ' },
  slotsFree: { en: 'slots free', kn: 'ಸ್ಲಾಟ್‌ಗಳು ಖಾಲಿ', hi: 'स्लॉट खाली' },
  monthlyPass: { en: 'Monthly pass', kn: 'ಮಾಸಿಕ ಪಾಸ್', hi: 'मासिक पास' },
  owner: { en: 'Owner', kn: 'ಮಾಲೀಕ', hi: 'मालिक' },
  wallet: { en: 'Wallet', kn: 'ವಾಲೆಟ್', hi: 'वॉलेट' },
  locations: { en: 'locations', kn: 'ಸ್ಥಳಗಳು', hi: 'स्थान' },
}
export const t = (lang: Lang, key: string) => STRINGS[key]?.[lang] || STRINGS[key]?.en || key

// ---- Pre-book / recurring, EV charging, add-ons, cheapest-nearby, support ----
export const addDays = (date: string, days: number) => {
  const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export const tomorrow = (from = new Date()) => addDays(localDateString(from), 1)
/** Dates for a booking series: once = just the start date; daily = N consecutive
 * days; weekdays = next N Mon–Fri days (skips Sat/Sun, start rolls to Monday). */
export function recurringDates(startDate: string, recurrence: Recurrence, occurrences = 7): string[] {
  const n = recurrence === 'once' ? 1 : Math.max(1, Math.min(30, Math.round(occurrences)))
  const out: string[] = []; let d = startDate
  while (out.length < n) {
    const day = new Date(d + 'T00:00:00Z').getUTCDay()
    if (recurrence !== 'weekdays' || (day >= 1 && day <= 5)) out.push(d)
    d = addDays(d, 1)
  }
  return out
}
export const RECURRENCES: { id: Recurrence; label: string; icon: string; hint: string }[] = [
  { id: 'once', label: 'One time', icon: '1️⃣', hint: 'Single booking on the chosen date' },
  { id: 'daily', label: 'Daily', icon: '📆', hint: 'Same time every day' },
  { id: 'weekdays', label: 'Weekdays', icon: '💼', hint: 'Mon–Fri only, weekends skipped' },
]

/** EV charging price: cheaper where the location lists EV charging as an amenity. */
export const evPricePerKwh = (s: Spot) => s.amenities.includes('EV charging') ? 16 : 22
export const EV_KWH_OPTIONS = [0, 10, 20, 30, 50] as const
export function evChargingQuote(s: Spot, kwh: number) {
  const units = Math.max(0, Math.min(100, kwh))
  const pricePerKwh = evPricePerKwh(s)
  return { kwh: units, pricePerKwh, amount: Math.round(units * pricePerKwh),
    available: vehicleSlots(s, 'EV Car').total > 0 || s.amenities.includes('EV charging'),
    chargeMinutes: Math.round(units / 7 * 60) } // ~7 kW AC charger
}
export const ADD_ON_PRICES = { valet: 99, carWash: 149 } as const
export function addOnQuote(s: Spot, opts: { valet?: boolean; carWash?: boolean; evKwh?: number }): BookingAddOns {
  const ev = evChargingQuote(s, opts.evKwh || 0)
  const valetAmount = opts.valet ? ADD_ON_PRICES.valet : 0
  const carWashAmount = opts.carWash ? ADD_ON_PRICES.carWash : 0
  return { valet: !!opts.valet, carWash: !!opts.carWash, evKwh: ev.kwh,
    evPricePerKwh: ev.pricePerKwh, valetAmount, carWashAmount, evAmount: ev.amount,
    total: valetAmount + carWashAmount + ev.amount }
}
export const addOnLabel = (a?: BookingAddOns) => !a || a.total <= 0 ? ''
  : [a.valet ? '🧑‍✈️ Valet' : '', a.carWash ? '🧼 Car wash' : '',
     a.evKwh > 0 ? `⚡ ${a.evKwh} kWh EV charging` : ''].filter(Boolean).join(' · ')

/** Price comparison across locations for a vehicle type at an hour.
 * Only locations that actually offer that vehicle pool and have a free slot. */
export function priceComparison(spots: Spot[], vehicle: VehicleType, hour: number) {
  return spots.filter(s => vehicleSlots(s, vehicle).total > 0 && vehicleAvailable(s, vehicle) > 0)
    .map(s => ({ spot: s, perHour: dynamicPrice(s, hour, vehicle).perHour,
      free: vehicleAvailable(s, vehicle), distanceKm: s.distanceKm }))
    .sort((a, b) => a.perHour - b.perHour || a.distanceKm - b.distanceKm)
}
export function cheapestNearby(spots: Spot[], vehicle: VehicleType, hour: number, selectedId?: string) {
  const rows = priceComparison(spots, vehicle, hour)
  const cheapest = rows[0] || null
  const selected = rows.find(r => r.spot.id === selectedId) || null
  const savingPerHour = cheapest && selected ? Math.max(0, selected.perHour - cheapest.perHour) : 0
  return { rows, cheapest, selected, savingPerHour,
    isCheapest: !!cheapest && !!selected && cheapest.spot.id === selected.spot.id,
    alert: cheapest && selected && cheapest.spot.id !== selected.spot.id && savingPerHour >= 5
      ? `💸 ${cheapest.spot.name} is ${inr(savingPerHour)}/hr cheaper than ${selected.spot.name} for ${vehicle} right now (${inr(cheapest.perHour)}/hr vs ${inr(selected.perHour)}/hr).`
      : cheapest ? `🏆 Cheapest ${vehicle} parking nearby: ${cheapest.spot.name} at ${inr(cheapest.perHour)}/hr (${cheapest.free} free, ${cheapest.distanceKm} km).` : '' }
}

/** Lost-vehicle help: exact slot/location of the user's latest active booking. */
export function lostVehicleHelp(bookings: Booking[], spots: Spot[], userId?: string): string {
  const mine = bookings.filter(b => b.status === 'confirmed' && (!userId || b.userId === userId))
    .sort((a, b) => bookingStart(b).getTime() - bookingStart(a).getTime())
  const b = mine[0]
  if (!b) return '🚗 No active booking found on this account. Check My Bookings, or tell me the location name and vehicle number and I will help you trace it. Support: support@parkeasy.in'
  const spot = spots.find(s => s.id === b.spotId)
  return [`🚗 Found it! Your vehicle ${b.vehicle} is at ${b.spotName}.`,
    `🅿️ Slot: ${b.slot}${b.slotAttributes?.length ? ` (${b.slotAttributes.join(' · ')})` : ''}`,
    `📅 Booked ${b.date} ${b.startHour}:00 for ${b.hours}h · booking ${b.code}`,
    spot ? `📍 ${spot.address} · Directions: ${directionsUrl(spot)}` : '',
    '👉 Open My Bookings → Entry pass and show the pass code at the entry desk if you still cannot find it. Valet/security can guide you to the slot.'].filter(Boolean).join('\n')
}
/** Local support bot: keyword replies, no external service. */
export function supportReply(message: string, ctx: { bookings?: Booking[]; spots?: Spot[]; userId?: string } = {}): string {
  const m = message.toLowerCase()
  if (/(lost|where.*(car|vehicle|bike)|find my|forgot.*park)/.test(m))
    return lostVehicleHelp(ctx.bookings || [], ctx.spots || [], ctx.userId)
  if (/(refund|cancel)/.test(m))
    return '↩️ Cancellation refunds: full refund 2+ hours before start, 50% within 2 hours, credited to your ParkEasy wallet instantly. Go to My Bookings → Cancel & refund. Payment refunds also land in the wallet.'
  if (/(extend|more time|extra hour|late)/.test(m))
    return '⏰ To extend: My Bookings (or Dashboard / Entry pass) → Extend time → choose +1/+2/+4 hours. Same slot is kept, each added hour is priced at that hour\'s rate including peak surge, then pay by Wallet/UPI/Card.'
  if (/(ev|charg)/.test(m))
    return '⚡ EV charging: choose EV Car in booking, pick a ⚡ EV charger slot, and add charging in kWh (10/20/30/50 kWh). Price is ₹16/kWh at locations with EV charging, ₹22/kWh elsewhere, added to your checkout and invoice.'
  if (/(valet|wash)/.test(m))
    return '🧑‍✈️ Add-ons at booking: Valet parking ₹99 and Car wash ₹149. Tick them in the booking screen before payment — they appear on your booking, entry pass and invoice.'
  if (/(recurring|daily|weekday|pre.?book|tomorrow|every day)/.test(m))
    return '📆 Pre-book & recurring: in the booking screen choose One time / Daily / Weekdays (Mon–Fri), set how many days, and pay once. Same slot and time each day; every date gets its own booking and entry pass in My Bookings.'
  if (/(monthly|pass)/.test(m))
    return '🎫 Monthly pass: open any location → Monthly pass tab. 30-day unlimited entry for your vehicle type, usually much cheaper than hourly. Active passes show on your dashboard.'
  if (/(payment|upi|card|otp|paid|money)/.test(m))
    return '💳 Payments are demo-only (UPI/Card/Wallet + OTP shown on screen, no real money). Invoices are under Payments — view, print, download or refund to wallet from there.'
  if (/(cheapest|cheap|price|offer|discount)/.test(m)) {
    const c = ctx.spots ? cheapestNearby(ctx.spots, 'Car', new Date().getHours()) : null
    return c?.alert || '💸 Use Cheapest first sorting on the home page, or check the cheapest-nearby alert — prices change with peak timing and demand.'
  }
  if (/(hello|hi|hey)/.test(m))
    return '👋 Hi! I can help with: lost vehicle, refunds, extending time, EV charging, valet/car wash, recurring bookings, monthly pass, payments and cheapest parking. Tap a topic below or type your question.'
  return '🤖 I can help with lost vehicle, refunds, extending, EV charging, valet/car wash, recurring bookings, monthly pass, payments and cheapest parking. For anything else, email support@parkeasy.in.'
}
export const SUPPORT_TOPICS = ['🚗 Lost my vehicle', '↩️ Refund / cancel', '⏰ Extend time',
  '⚡ EV charging', '🧑‍✈️ Valet & car wash', '📆 Recurring booking', '💸 Cheapest parking']

// ---- Referral: share code, apply code, both earn points ----
export const REFERRAL_POINTS = 200
export const referralCodeFor = (u: { id: string; name: string }) =>
  'PE-' + u.name.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase().padEnd(4, 'X') + '-' +
  bookingCode(u.id).slice(3, 7)
export function applyReferral(users: User[], code: string, newUserId: string):
  { users: User[]; ok: boolean; reason: string; referrer?: User } {
  const clean = code.trim().toUpperCase()
  if (!clean) return { users, ok: false, reason: 'Enter a referral code' }
  const referrer = users.find(u => referralCodeFor(u) === clean)
  const me = users.find(u => u.id === newUserId)
  if (!referrer) return { users, ok: false, reason: '❌ Referral code not found' }
  if (!me) return { users, ok: false, reason: '❌ Login first to apply a referral code' }
  if (referrer.id === newUserId) return { users, ok: false, reason: '❌ You cannot use your own referral code' }
  if (me.referredBy) return { users, ok: false, reason: '❌ Referral already applied on this account' }
  const updated = users.map(u => u.id === referrer.id ? { ...u, points: u.points + REFERRAL_POINTS }
    : u.id === newUserId ? { ...u, points: u.points + REFERRAL_POINTS, referredBy: referrer.id } : u)
  return { users: updated, ok: true, referrer,
    reason: `🎉 Referral applied! You and ${referrer.name} both earned ${REFERRAL_POINTS} points.` }
}

// ---- Support page: help topics, FAQ, local tickets ----
export type SupportTopicId = 'booking' | 'payment' | 'refund' | 'lost-vehicle' | 'ev' | 'account' | 'other'
export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent'
export interface SupportTicket {
  id: string; code: string; userId: string; userName: string; userEmail: string;
  topic: SupportTopicId; priority: TicketPriority; subject: string; message: string;
  bookingCode?: string; status: TicketStatus; createdAt: string; updatedAt: string;
  reply?: string;
}
export const HELP_TOPICS: { id: SupportTopicId; icon: string; title: string; blurb: string; chat: string }[] = [
  { id: 'booking', icon: '🎟️', title: 'Booking help', blurb: 'Reserve, change, extend or cancel a parking booking.', chat: 'How do I extend my booking time?' },
  { id: 'payment', icon: '💳', title: 'Payments', blurb: 'UPI, card, wallet, OTP and invoice questions.', chat: 'Payment and invoice help' },
  { id: 'refund', icon: '↩️', title: 'Refunds', blurb: 'Cancellation policy and wallet refund status.', chat: 'Refund / cancel help' },
  { id: 'lost-vehicle', icon: '🚗', title: 'Lost vehicle', blurb: 'Find your exact slot, location and entry pass.', chat: 'Lost my vehicle' },
  { id: 'ev', icon: '⚡', title: 'EV charging', blurb: 'Charger slots, kWh pricing and charging time.', chat: 'EV charging price?' },
  { id: 'account', icon: '👤', title: 'Account & wallet', blurb: 'Login, profile, saved plates, points and top-ups.', chat: 'Monthly pass and wallet help' },
]
export const SUPPORT_FAQS: { topic: SupportTopicId; q: string; a: string }[] = [
  { topic: 'booking', q: 'How do I book a parking slot?', a: 'Login, choose a Hubli or Dharwad location, select vehicle type, date, start time and your exact slot by priority, then pay by UPI, card or wallet. Your QR-style entry pass appears after payment.' },
  { topic: 'booking', q: 'Can I extend my parking time?', a: 'Yes. Open My Bookings, your dashboard, or the entry pass and choose Extend time (+1, +2 or +4 hours). Each added hour is priced at that hour’s vehicle and peak-timing rate, subject to slot availability.' },
  { topic: 'booking', q: 'Can I pre-book or book daily?', a: 'Yes. In the booking screen choose Tomorrow, Daily, or Weekdays (Mon–Fri), set the number of days, and pay once. Every date gets its own booking and entry pass.' },
  { topic: 'payment', q: 'Which payment methods are accepted?', a: 'This demo supports UPI, card and ParkEasy wallet with an OTP confirmation shown on screen. No real money moves. Every successful payment creates an invoice under Payments.' },
  { topic: 'payment', q: 'Where is my invoice?', a: 'Open Payments & invoices from the header or dashboard. You can view, print/save as PDF, download, or refund an eligible payment to your wallet.' },
  { topic: 'refund', q: 'What is the cancellation refund policy?', a: 'Cancel 2 or more hours before start for a full refund. Within 2 hours, 50% is refunded. Refunds are credited instantly to your ParkEasy wallet in this demo.' },
  { topic: 'refund', q: 'How long does a refund take?', a: 'Wallet refunds are instant here. If a refund does not appear in Wallet or Payments, create a support ticket with your booking or invoice code.' },
  { topic: 'lost-vehicle', q: 'I cannot find my vehicle. What should I do?', a: 'Open Support chat and tap Lost my vehicle, or check My Bookings → Entry pass. ParkEasy shows your location, exact slot, vehicle number, booking code and Google Maps directions.' },
  { topic: 'ev', q: 'How is EV charging priced?', a: 'Add 10, 20, 30 or 50 kWh during booking. Charging is ₹16/kWh at locations listing EV charging as an amenity and ₹22/kWh elsewhere, with an estimated charge time shown before payment.' },
  { topic: 'ev', q: 'How do I get an EV charger slot?', a: 'Choose EV Car as the vehicle type and select the EV charger priority in the slot picker. Free charger slots are highlighted; if none match, ParkEasy tells you instead of assigning a different slot silently.' },
  { topic: 'account', q: 'Do I need an account to use ParkEasy?', a: 'Yes. Locations, booking, wallet and dashboards are available only after login or sign-up. Demo accounts are shown on the login screen.' },
  { topic: 'account', q: 'How do loyalty points work?', a: 'Earn 1 point per ₹10 booked and 20 points per review. Redeem 100 points for ₹10 off. Referral codes give both users 200 points.' },
]
export const ticketCodeFor = (id: string) => 'SUP-' + bookingCode(id).slice(3, 9)
export function validateTicket(input: { subject: string; message: string }): string {
  if (input.subject.trim().length < 4) return 'Enter a subject of at least 4 characters'
  if (input.message.trim().length < 10) return 'Describe the issue in at least 10 characters'
  if (input.subject.trim().length > 120) return 'Subject must be 120 characters or less'
  if (input.message.trim().length > 2000) return 'Message must be 2000 characters or less'
  return ''
}
export function createSupportTicket(input: {
  id: string; user: { id: string; name: string; email: string }; topic: SupportTopicId;
  priority: TicketPriority; subject: string; message: string; bookingCode?: string; date: string;
}): SupportTicket {
  return { id: input.id, code: ticketCodeFor(input.id), userId: input.user.id,
    userName: input.user.name, userEmail: input.user.email, topic: input.topic,
    priority: input.priority, subject: input.subject.trim(), message: input.message.trim(),
    bookingCode: input.bookingCode?.trim().toUpperCase() || undefined,
    status: 'open', createdAt: input.date, updatedAt: input.date }
}
export const TICKET_STATUSES: { id: TicketStatus; label: string }[] = [
  { id: 'open', label: 'Open' }, { id: 'in-progress', label: 'In progress' },
  { id: 'resolved', label: 'Resolved' }, { id: 'closed', label: 'Closed' },
]
export function updateTicketStatus(tickets: SupportTicket[], id: string, status: TicketStatus, date: string): SupportTicket[] {
  return tickets.map(t => t.id === id ? { ...t, status, updatedAt: date,
    reply: status === 'resolved' ? 'Marked resolved by ParkEasy support. Reopen by creating a new ticket if the issue continues.'
      : status === 'in-progress' ? 'Our support team is looking into this ticket.' : t.reply } : t)
}
export const visibleTickets = (tickets: SupportTicket[], user: { id: string; role: Role }) =>
  (user.role === 'admin' ? tickets : tickets.filter(t => t.userId === user.id))
    .slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
export const searchFaqs = (query: string, topic: SupportTopicId | 'all' = 'all') => {
  const q = query.trim().toLowerCase()
  return SUPPORT_FAQS.filter(f => (topic === 'all' || f.topic === topic) &&
    (!q || (f.q + ' ' + f.a).toLowerCase().includes(q)))
}
