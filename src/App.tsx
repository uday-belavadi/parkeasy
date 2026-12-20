import { useEffect, useMemo, useRef, useState } from 'react'
import { Spot, Booking, Review, Txn, Notice, VehicleType, VEHICLES, seedSpots, seedReviews, seedNotices, searchSpots, suggestions, available, occupancy, dynamicPrice, priceQuote, refundFor, analytics, ratingBreakdown, loyaltyTier, bookingCode, qrPattern, assignSlot, upgradeSpots, uid, inr, User, Payment, PaymentMethod, Role, seedUsers, authenticate, hashPassword, validEmail, validPhone, validUpi, validCard, maskCard, makeOtp, invoiceIdFor, invoiceText, userStats, VEHICLE_TYPES, VehicleSlotConfig, PeakConfig, defaultPeak, vehicleSlots, vehicleAvailable, vehicleBasePrice, createSpot, updateVehicleSlots, ensureSpotConfig, isPeakHour, peakLabel, EXTEND_OPTIONS, extensionQuote, applyExtension, bookingEnd, SlotPriority, SLOT_PRIORITIES, slotLayout, recommendSlot, slotMatchesPriority, slotPriorityLabel, applySlotEdit, nextSlotIndex, slotIdFor, SiteSettings, defaultSettings, ParkingSlot, MonthlyPass, ZONES, directionsUrl, availabilityAt, monthlyPassQuote, passValidUntil, normalizePlate, validPlate, addSavedPlate, ownerStats, spotGradient, Lang, LANGS, t as tr, Recurrence, RECURRENCES, recurringDates, tomorrow, EV_KWH_OPTIONS, evChargingQuote, ADD_ON_PRICES, addOnQuote, addOnLabel, priceComparison, cheapestNearby, supportReply, SUPPORT_TOPICS, ChatMessage, SupportTicket, SupportTopicId, TicketPriority, TicketStatus, HELP_TOPICS, TICKET_STATUSES, validateTicket, createSupportTicket, updateTicketStatus, visibleTickets, searchFaqs, REFERRAL_POINTS, referralCodeFor, applyReferral, localDateString } from './logic'

function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem('parkeasy:' + key); if (!v) return fallback
    const parsed = JSON.parse(v)
    // Corrupt / wrong-shaped saved data must not crash the app.
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback
    if (fallback && typeof fallback === 'object' && !Array.isArray(fallback) &&
        (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))) return fallback
    if (typeof fallback === 'number' && !Number.isFinite(parsed)) return fallback
    if (typeof fallback === 'string' && typeof parsed !== 'string') return fallback
    if (typeof fallback === 'boolean' && typeof parsed !== 'boolean') return fallback
    return parsed } catch { return fallback }
}
const today = () => localDateString()
const AMENITIES = ['EV charging', 'Valet', 'CCTV', '24x7', 'Security', 'Car wash', 'Shuttle']
type View = 'home' | 'dashboard' | 'bookings' | 'wallet' | 'payments' | 'admin' | 'alerts' | 'owner' | 'support'

export default function App() {
  const [view, setView] = useState<View>('home')
  const [spots, setSpots] = useState<Spot[]>(() => upgradeSpots(load('spots', seedSpots)))
  const [bookings, setBookings] = useState<Booking[]>(() => load('bookings', []))
  const [reviews, setReviews] = useState<Review[]>(() => load('reviews', seedReviews))
  const [wallet, setWallet] = useState<number>(() => load('wallet', 500))
  const [txns, setTxns] = useState<Txn[]>(() => load('txns', [{ id: 't0', label: 'Welcome bonus', amount: 500, date: today() }]))
  const [points, setPoints] = useState<number>(() => load('points', 100))
  const [favourites, setFavourites] = useState<string[]>(() => load('favourites', []))
  const [notices, setNotices] = useState<Notice[]>(() => load('notices', seedNotices))
  const [helped, setHelped] = useState<string[]>(() => load('helped', []))
  const [toast, setToast] = useState('')
  // search & filters
  const [q, setQ] = useState(''); const [showSug, setShowSug] = useState(false)
  const [maxPrice, setMaxPrice] = useState(120); const [onlyAvail, setOnlyAvail] = useState(false)
  const [sort, setSort] = useState('distance'); const [typeF, setTypeF] = useState(''); const [zoneF, setZoneF] = useState('')
  const [amenityF, setAmenityF] = useState(''); const [vehicleF, setVehicleF] = useState<VehicleType | ''>('')
  const [minRating, setMinRating] = useState(0); const [favOnly, setFavOnly] = useState(false)
  const [mapMode, setMapMode] = useState(true)
  const [lang, setLang] = useState<Lang>(() => load('lang', 'en'))
  const [theme, setTheme] = useState<'dark'|'light'>(() => load('theme', 'dark'))
  const [passes, setPasses] = useState<MonthlyPass[]>(() => load('passes', []))
  const [availDate, setAvailDate] = useState(today()); const [availHour, setAvailHour] = useState(10)
  const [availHours, setAvailHours] = useState(2); const [checkAvail, setCheckAvail] = useState(false)
  const [bookingMode, setBookingMode] = useState<'hourly'|'monthly'>('hourly')
  const [plateInput, setPlateInput] = useState('')
  const [recurrence, setRecurrence] = useState<Recurrence>('once'); const [occurrences, setOccurrences] = useState(7)
  const [valet, setValet] = useState(false); const [carWash, setCarWash] = useState(false); const [evKwh, setEvKwh] = useState(0)
  const [cheapAlert, setCheapAlert] = useState<boolean>(() => load('cheapAlert', true))
  const [showSupport, setShowSupport] = useState(false); const [supportInput, setSupportInput] = useState('')
  const [chat, setChat] = useState<ChatMessage[]>(() => load('chat', []))
  const [referralInput, setReferralInput] = useState('')
  const [tickets, setTickets] = useState<SupportTicket[]>(() => load('supportTickets', []))
  const [ticketForm, setTicketForm] = useState({ topic:'booking' as SupportTopicId, priority:'normal' as TicketPriority, subject:'', message:'', bookingCode:'' })
  const [faqQuery, setFaqQuery] = useState(''); const [faqTopic, setFaqTopic] = useState<SupportTopicId|'all'>('all')
  const [openFaq, setOpenFaq] = useState(0)
  const [ownerForm, setOwnerForm] = useState({ name:'', area:'', address:'', zone:'Hubli', vehicle:'Car' as VehicleType, slots:20, price:20, monthlyPass:1000 })
  // booking
  const [selected, setSelected] = useState<Spot | null>(null)
  const [pass, setPass] = useState<Booking | null>(null)
  const [vehicle, setVehicle] = useState('KA 25 MN 1234'); const [vehicleType, setVehicleType] = useState<VehicleType>('Car')
  const [date, setDate] = useState(today()); const [startHour, setStartHour] = useState(10); const [hours, setHours] = useState(2)
  const [redeem, setRedeem] = useState(false)
  const [slotPriority, setSlotPriority] = useState<SlotPriority>('recommended')
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [reviewRating, setReviewRating] = useState(5); const [reviewText, setReviewText] = useState('')
  const [topup, setTopup] = useState(200); const [bookingTab, setBookingTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming')
  const [adminSpot, setAdminSpot] = useState('s1'); const [slotCols, setSlotCols] = useState(10)
  const [users, setUsers] = useState<User[]>(() => { const saved = load<User[]>('users', seedUsers); const valid = saved.filter(u => u && u.id && u.email && u.passwordHash); return [...seedUsers.filter(seed => !valid.some(u => u.id === seed.id)), ...valid] })
  const [sessionId, setSessionId] = useState<string>(() => load('session', ''))
  const [payments, setPayments] = useState<Payment[]>(() => load('payments', []))
  const [showAuth, setShowAuth] = useState(false); const [authMode, setAuthMode] = useState<'login'|'signup'>('login')
  const [authForm, setAuthForm] = useState({ name:'', email:'user@parkeasy.in', phone:'', password:'', role:'user' as Role, referral:'' })
  const [checkout, setCheckout] = useState<null | { kind:'booking'|'topup'|'extend'|'pass'; amount:number; label:string; booking?: Booking; extendHours?: number }>(null)
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI')
  const [payForm, setPayForm] = useState({ upi:'uday@okhdfc', card:'4242 4242 4242 4242', expiry:'12/28', cvv:'123', name:'Uday Belavadi' })
  const [otpStep, setOtpStep] = useState(false); const [otpInput, setOtpInput] = useState(''); const [otpCode, setOtpCode] = useState('')
  const [invoice, setInvoice] = useState<Payment | null>(null)
  const payingRef = useRef(false)
  const [extendFor, setExtendFor] = useState<Booking | null>(null); const [extendHours, setExtendHours] = useState<number>(1)
  const [dashTab, setDashTab] = useState<'overview'|'bookings'|'favourites'|'alerts'|'profile'>('overview')
  const [adminTab, setAdminTab] = useState<'overview'|'locations'|'bookings'|'users'|'payments'|'settings'>('overview')
  const [settings, setSettings] = useState<SiteSettings>(() => ({ ...defaultSettings(), ...load('settings', {}) }))
  const [slotEditor, setSlotEditor] = useState<null | { isNew: boolean; offset: number; slotId: string;
    vehicle: VehicleType; label: string; premiumPerHour: number; evCharger: boolean; covered: boolean;
    cctv: boolean; wide: boolean; nearEntry: boolean; status: 'free'|'blocked'|'occupied' }>(null)
  const [locForm, setLocForm] = useState({ name:'', area:'', address:'', zone:'Hubli', type:'Covered' as Spot['type'],
    image:'🅿️', distanceKm:2, monthlyPass:1200, amenities:'' })
  const [profile, setProfile] = useState({ name:'', phone:'', vehicle:'' })
  const blankCfg = (): Record<VehicleType, VehicleSlotConfig> => ({
    Bike:{total:30,booked:0,blocked:0,pricePerHour:15}, Car:{total:50,booked:0,blocked:0,pricePerHour:30},
    'EV Car':{total:10,booked:0,blocked:0,pricePerHour:35}, SUV:{total:15,booked:0,blocked:0,pricePerHour:40},
    Van:{total:5,booked:0,blocked:0,pricePerHour:50} })
  const [newLoc, setNewLoc] = useState({ name:'', area:'', address:'', zone:'Hubli', type:'Covered' as Spot['type'],
    image:'🅿️', distanceKm:2, monthlyPass:1200, x:60, y:65, amenities:['CCTV','Security'] as string[] })
  const [newCfg, setNewCfg] = useState(blankCfg)
  const [newPeak, setNewPeak] = useState<PeakConfig>(defaultPeak)
  const [adminVehicle, setAdminVehicle] = useState<VehicleType>('Car')
  const currentUser = users.find(u => u.id === sessionId && u.active) || null
  const isAdmin = currentUser?.role === 'admin'
  const isOwner = currentUser?.role === 'owner' || isAdmin
  const savedPlates = currentUser?.vehicles?.length ? currentUser.vehicles : currentUser ? [currentUser.vehicle] : []

  useEffect(() => { localStorage.setItem('parkeasy:spots', JSON.stringify(spots)) }, [spots])
  useEffect(() => { localStorage.setItem('parkeasy:bookings', JSON.stringify(bookings)) }, [bookings])
  useEffect(() => { localStorage.setItem('parkeasy:reviews', JSON.stringify(reviews)) }, [reviews])
  useEffect(() => { localStorage.setItem('parkeasy:wallet', JSON.stringify(wallet)) }, [wallet])
  useEffect(() => { localStorage.setItem('parkeasy:txns', JSON.stringify(txns)) }, [txns])
  useEffect(() => { localStorage.setItem('parkeasy:points', JSON.stringify(points)) }, [points])
  useEffect(() => { localStorage.setItem('parkeasy:favourites', JSON.stringify(favourites)) }, [favourites])
  useEffect(() => { localStorage.setItem('parkeasy:notices', JSON.stringify(notices)) }, [notices])
  useEffect(() => { localStorage.setItem('parkeasy:helped', JSON.stringify(helped)) }, [helped])
  useEffect(() => { localStorage.setItem('parkeasy:users', JSON.stringify(users)) }, [users])
  useEffect(() => { localStorage.setItem('parkeasy:session', JSON.stringify(sessionId)) }, [sessionId])
   useEffect(() => { localStorage.setItem('parkeasy:settings', JSON.stringify(settings)) }, [settings])
  useEffect(() => { localStorage.setItem('parkeasy:payments', JSON.stringify(payments)) }, [payments])
  useEffect(() => { localStorage.setItem('parkeasy:lang', JSON.stringify(lang)) }, [lang])
  useEffect(() => { localStorage.setItem('parkeasy:theme', JSON.stringify(theme)) }, [theme])
  useEffect(() => { localStorage.setItem('parkeasy:passes', JSON.stringify(passes)) }, [passes])
  useEffect(() => { localStorage.setItem('parkeasy:chat', JSON.stringify(chat)) }, [chat])
  useEffect(() => { localStorage.setItem('parkeasy:cheapAlert', JSON.stringify(cheapAlert)) }, [cheapAlert])
  useEffect(() => { localStorage.setItem('parkeasy:supportTickets', JSON.stringify(tickets)) }, [tickets])
  useEffect(() => { if (currentUser) { setWallet(currentUser.wallet); setPoints(currentUser.points); setFavourites(currentUser.favourites); setVehicle(currentUser.vehicle); setProfile({name:currentUser.name, phone:currentUser.phone, vehicle:currentUser.vehicle}) } }, [sessionId]) // eslint-disable-line
  useEffect(() => { if (sessionId) setUsers(us => us.map(u => u.id===sessionId ? {...u, wallet, points, favourites} : u)) }, [wallet, points, favourites]) // eslint-disable-line
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4000); return () => clearTimeout(t) }, [toast])
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key !== 'Escape') return
      setSelected(null); setPass(null); setShowAuth(false); setCheckout(null); setInvoice(null); setExtendFor(null); setShowSupport(false) }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [])

  const results = useMemo(() => searchSpots(spots, q, maxPrice, onlyAvail, sort,
    { type: typeF, zone: zoneF, amenity: amenityF, vehicle: vehicleF, minRating, favouritesOnly: favOnly, favourites })
    .filter(s => !checkAvail || availabilityAt(s, vehicleF || 'Car', bookings, availDate, availHour, availHours).available),
    [spots, q, maxPrice, onlyAvail, sort, typeF, zoneF, amenityF, vehicleF, minRating, favOnly, favourites, checkAvail, bookings, availDate, availHour, availHours])
  const stats = useMemo(() => analytics(spots, bookings), [spots, bookings])
  const sug = useMemo(() => suggestions(spots, q), [spots, q])
  const tier = loyaltyTier(points)
  const myNotices = notices.filter(n => !n.userId || n.userId === currentUser?.id)
  const unread = myNotices.filter(n => !n.read).length
  const spotReviews = selected ? reviews.filter(r => r.spotId === selected.id) : []
  const slotOptions = useMemo(() => selected ? slotLayout(selected, vehicleType, bookings, { date, startHour, hours }) : [],
    [selected, vehicleType, bookings, date, startHour, hours])
  const recommendedSlot = useMemo(() => recommendSlot(slotOptions, slotPriority), [slotOptions, slotPriority])
  const chosenSlot = slotOptions.find(x => x.id === selectedSlotId && x.status === 'free') || recommendedSlot
  const quote = selected ? priceQuote(selected, startHour, hours, vehicleType, redeem ? points : 0, chosenSlot?.premiumPerHour || 0) : null
  const zones = [...new Set([...ZONES, ...spots.map(s => s.zone)])]
  const addOns = selected ? addOnQuote(selected, { valet, carWash, evKwh }) : null
  const seriesDates = recurringDates(date, recurrence, occurrences)
  const perBookingTotal = quote && addOns ? quote.amount + addOns.total : 0
  const seriesTotal = perBookingTotal * seriesDates.length
  const cheapest = cheapestNearby(spots, vehicleF || 'Car', new Date().getHours())
  const comparison = selected ? cheapestNearby(spots, vehicleType, startHour, selected.id) : null

  function notify(icon: string, title: string, body: string) {
    setNotices(ns => [{ id: uid(), icon, title, body, date: today(), read: false, userId: currentUser?.id }, ...ns])
  }
  function toggleFav(id: string, name: string) {
    const on = favourites.includes(id)
    setFavourites(on ? favourites.filter(f => f !== id) : [...favourites, id])
    setToast(on ? `Removed ${name} from favourites` : `❤️ ${name} saved to favourites`)
  }
  function openSpot(spot: Spot) {
    setSelected(spot); setSlotPriority('recommended'); setSelectedSlotId(''); setValet(false); setCarWash(false); setEvKwh(0); setRecurrence('once')
    const firstFree = VEHICLES.find(v => vehicleAvailable(spot, v.type) > 0)
    if (firstFree && vehicleAvailable(spot, vehicleType) <= 0) setVehicleType(firstFree.type)
  }
  function choosePriority(p: SlotPriority) {
    setSlotPriority(p)
    const rec = recommendSlot(slotOptions, p)
    setSelectedSlotId(rec?.id || '')
    if (!rec) setToast(`❌ No free ${slotPriorityLabel(p)} slot for ${vehicleType} here — pick another priority or slot`)
  }
  function requireLogin(): boolean {
    if (currentUser) return true
    setShowAuth(true); setToast('🔐 Login to continue — demo user@parkeasy.in / user123'); return false
  }
  function loginAs(u: User) {
    setSessionId(u.id); setShowAuth(false); setWallet(u.wallet); setPoints(u.points); setFavourites(u.favourites)
    setVehicle(u.vehicle); setView(u.role === 'admin' ? 'admin' : u.role === 'owner' ? 'owner' : 'dashboard')
    setToast(`👋 Welcome ${u.name} (${u.role})`)
  }
  function doLogin() {
    const u = authenticate(users, authForm.email, authForm.password)
    if (!u) { setToast('❌ Wrong email/password or account disabled'); return }
    loginAs(u)
  }
  function doSignup() {
    if (!authForm.name.trim() || !validEmail(authForm.email) || !validPhone(authForm.phone) || authForm.password.length < 6) {
      setToast('❌ Enter name, valid email, 10-digit phone, password 6+ chars'); return }
    if (users.some(u => u.email.toLowerCase() === authForm.email.trim().toLowerCase())) { setToast('❌ Account already exists, login instead'); return }
    const u: User = { id: uid(), name: authForm.name.trim(), email: authForm.email.trim(), phone: authForm.phone,
      vehicle: 'KA 25 MN 1234', vehicles: ['KA 25 MN 1234'], passwordHash: hashPassword(authForm.password), role: authForm.role === 'owner' ? 'owner' : 'user',
      active: true, wallet: 500, points: 100, favourites: [], createdAt: today() }
    let allUsers = [...users, u]; let finalUser = u
    if (authForm.referral.trim()) {
      const r = applyReferral(allUsers, authForm.referral, u.id)
      if (r.ok) { allUsers = r.users; finalUser = r.users.find(x => x.id === u.id) || u
        notify('🎁','Referral bonus', r.reason) } else setToast(r.reason)
    }
    setUsers(allUsers); notify('🎉','Account created','Welcome bonus ₹500 + 100 points added.')
    setTimeout(() => loginAs(finalUser), 0)
  }
  function logout() { setSessionId(''); setView('home'); setShowAuth(false); setAuthMode('login'); setSelected(null); setCheckout(null); setShowSupport(false); setToast('Logged out — login to continue') }
  function savePlate(plate: string) {
    if (!currentUser) return
    const plates = addSavedPlate(savedPlates, plate)
    if (plates.length !== savedPlates.length)
      setUsers(us => us.map(u => u.id === currentUser.id ? { ...u, vehicles: plates, vehicle: normalizePlate(plate) } : u))
  }
  function askSupport(text: string) {
    const q = text.trim(); if (!q) return
    const reply = supportReply(q, { bookings, spots, userId: currentUser?.id })
    setChat(c => [...c, { id: uid(), from:'user', text: q, date: today(), userId: currentUser?.id },
      { id: uid(), from:'bot', text: reply, date: today(), userId: currentUser?.id }])
    setSupportInput(''); setShowSupport(true)
  }
  function submitTicket() {
    if (!currentUser) { requireLogin(); return }
    const error = validateTicket(ticketForm)
    if (error) { setToast('❌ ' + error); return }
    const ticket = createSupportTicket({ id: uid(), user: currentUser, topic: ticketForm.topic,
      priority: ticketForm.priority, subject: ticketForm.subject, message: ticketForm.message,
      bookingCode: ticketForm.bookingCode, date: today() })
    setTickets(ts => [ticket, ...ts])
    setTicketForm({ topic:'booking', priority:'normal', subject:'', message:'', bookingCode:'' })
    notify('🎫', 'Support ticket created', `${ticket.code}: ${ticket.subject}`)
    setToast(`✅ Ticket ${ticket.code} created — status Open`)
  }
  function setTicketStatus(ticket: SupportTicket, status: TicketStatus) {
    setTickets(ts => updateTicketStatus(ts, ticket.id, status, today()))
    setToast(`🎫 ${ticket.code} marked ${status.replace('-', ' ')}`)
  }
  function applyMyReferral() {
    if (!currentUser) { requireLogin(); return }
    const r = applyReferral(users, referralInput, currentUser.id)
    setToast(r.reason)
    if (r.ok) { setUsers(r.users); setPoints(points + REFERRAL_POINTS); setReferralInput('')
      notify('🎁','Referral bonus', r.reason) }
  }
  function book() {
    if (settings.maintenance) { setToast(`🛠️ ${settings.maintenanceMessage}`); return }
    if (!requireLogin()) return
    if (!selected || !quote || !currentUser) return
    if (vehicleSlots(selected, vehicleType).total <= 0) { setToast(`❌ ${selected.name} has no ${vehicleType} slots`); return }
    if (vehicleAvailable(selected, vehicleType) <= 0) { setToast(`❌ ${vehicleType} slots full at ${selected.name} — try another vehicle type`); return }
    if (!vehicle.trim()) { setToast('❌ Enter vehicle number'); return }
    if (!validPlate(vehicle)) { setToast('❌ Enter valid vehicle plate like KA 25 MN 1234'); return }
    if (date < today()) { setToast('❌ Choose today or a future date'); return }
    if (bookingMode === 'hourly' && date === today() && startHour < new Date().getHours()) { setToast('❌ Start time has already passed — choose a later hour'); return }
    if (bookingMode === 'monthly') {
      const mq = monthlyPassQuote(selected, vehicleType)
      setPayMethod(wallet >= mq.amount ? 'Wallet' : 'UPI'); setOtpStep(false); setOtpInput('')
      setCheckout({ kind:'pass', amount: mq.amount, label: `Monthly pass · ${selected.name} · ${vehicleType}` }); return }
    if (!chosenSlot) { setToast(`❌ No free ${slotPriorityLabel(slotPriority)} slot — choose another priority/slot`); return }
    setPayMethod(wallet >= seriesTotal ? 'Wallet' : 'UPI'); setOtpStep(false); setOtpInput('')
    setCheckout({ kind:'booking', amount: seriesTotal,
      label: `Parking · ${selected.name} · slot ${chosenSlot.label}${seriesDates.length > 1 ? ` · ${recurrence} ×${seriesDates.length}` : ''}${addOns?.total ? ` · ${addOnLabel(addOns)}` : ''}` })
  }
  function validatePayment(): boolean {
    if (!checkout || !currentUser) return false
    if (checkout.kind === 'topup' && payMethod === 'Wallet') { setToast('❌ Wallet top-up must be paid by UPI or Card'); return false }
    if (payMethod === 'Wallet' && wallet < checkout.amount) { setToast('❌ Insufficient wallet — choose UPI/Card or top up'); return false }
    if (payMethod === 'UPI' && !validUpi(payForm.upi)) { setToast('❌ Enter valid UPI id like name@okhdfc'); return false }
    if (payMethod === 'Card' && !validCard(payForm.card, payForm.expiry, payForm.cvv)) { setToast('❌ Invalid card / expiry / CVV (demo card 4242…)'); return false }
    return true
  }
  function startOtp() {
    if (!validatePayment() || !checkout) return
    if (payMethod === 'Wallet') { finalizePayment(); return }
    const code = makeOtp(checkout.label + checkout.amount + Date.now()); setOtpCode(code); setOtpStep(true)
    setToast(`📩 Demo OTP sent: ${code}`)
  }
  function finalizePayment() {
    if (!checkout || !currentUser || payingRef.current) return
    payingRef.current = true
    try { finalizePaymentOnce() } finally { payingRef.current = false }
  }
  function finalizePaymentOnce() {
    if (!checkout || !currentUser) return
    if (!validatePayment()) return
    if (settings.maintenance && checkout.kind !== 'topup') { setToast(`🛠️ ${settings.maintenanceMessage}`); return }
    if (payMethod !== 'Wallet' && otpInput !== otpCode) { setToast('❌ Wrong OTP'); return }
    const pid = uid(), inv = invoiceIdFor(pid)
    const detail = payMethod === 'UPI' ? payForm.upi : payMethod === 'Card' ? maskCard(payForm.card) : 'ParkEasy wallet'
    let bookingCodeMade = ''
    savePlate(vehicle)
    if (checkout.kind === 'pass' && selected) {
      const id = uid(); bookingCodeMade = bookingCode(id + selected.id)
      const passObj: MonthlyPass = { id, code: bookingCodeMade, userId: currentUser.id, userName: currentUser.name,
        spotId: selected.id, spotName: selected.name, vehicle: normalizePlate(vehicle), vehicleType,
        startDate: date, validUntil: passValidUntil(date), amount: checkout.amount, status: 'active', paymentId: pid }
      setPasses([passObj, ...passes]); setPoints(points + Math.floor(checkout.amount / 10))
      if (payMethod === 'Wallet') setWallet(wallet - checkout.amount)
      notify('🎫', 'Monthly pass active', `${selected.name} ${vehicleType} pass ${bookingCodeMade} valid till ${passObj.validUntil}. Invoice ${inv}.`)
      setSelected(null)
    } else if (checkout.kind === 'booking' && selected && quote) {
      const liveSpot = spots.find(x => x.id === selected.id) || selected
      const liveSlot = slotLayout(liveSpot, vehicleType, bookings, { date, startHour, hours })
        .find(x => x.id === chosenSlot?.id)
      const slotFreeAllDates = seriesDates.every(d =>
        slotLayout(liveSpot, vehicleType, bookings, { date: d, startHour, hours })
          .find(x => x.id === chosenSlot?.id)?.status === 'free')
      if (!liveSlot || liveSlot.status !== 'free' || !slotFreeAllDates) {
        setToast('❌ That slot was just taken — please pick another slot'); setCheckout(null); setOtpStep(false); return }
      const seriesId = seriesDates.length > 1 ? 'SER-' + uid().toUpperCase() : undefined
      const made: Booking[] = seriesDates.map((d, i) => {
        const id = uid()
        return { id, code: bookingCode(id + selected.id + d), spotId: selected.id, spotName: selected.name,
          vehicle: vehicle.toUpperCase(), vehicleType, date: d, startHour, hours,
          amount: perBookingTotal, baseAmount: quote.baseAmount + (addOns?.total || 0), discount: quote.discount,
          slot: liveSlot.label, slotId: liveSlot.id, slotPriority, slotAttributes: liveSlot.attributes,
          slotPremiumPerHour: liveSlot.premiumPerHour, status: 'confirmed' as const,
          createdAt: new Date().toISOString(), pointsEarned: Math.floor(perBookingTotal / 10),
          userId: currentUser.id, userName: currentUser.name, paymentId: pid, paymentMethod: payMethod,
          recurrence, seriesId, addOns: addOns || undefined }
      })
      const b = made[0]; bookingCodeMade = b.code
      const pointsUsed = redeem ? Math.floor(quote.pointsDiscount / 10) * 100 : 0
      setBookings([...made, ...bookings])
      setPoints(points - pointsUsed + made.reduce((a, x) => a + x.pointsEarned, 0))
      if (payMethod === 'Wallet') setWallet(wallet - checkout.amount)
      setSpots(spots.map(s => s.id === selected.id ? updateVehicleSlots(s, vehicleType, { booked: vehicleSlots(s, vehicleType).booked + 1 }) : s))
      notify('🎟️', seriesDates.length > 1 ? `${seriesDates.length} bookings confirmed` : 'Booking confirmed',
        `${selected.name}, slot ${b.slot} (${slotPriorityLabel(slotPriority)}), ${seriesDates[0]}${seriesDates.length > 1 ? ` → ${seriesDates[seriesDates.length-1]} (${recurrence})` : ''} ${startHour}:00${addOns?.total ? ` · ${addOnLabel(addOns)}` : ''}. Invoice ${inv}.`)
      setSelected(null); setPass(b)
    } else if (checkout.kind === 'topup') {
      const cashback = checkout.amount >= 500 ? Math.round(checkout.amount * 0.05) : 0
      setWallet(wallet + checkout.amount + cashback)
      notify('👛','Wallet topped up',`Added ${inr(checkout.amount)}${cashback ? ` + ${inr(cashback)} cashback` : ''} via ${payMethod}.`)
    } else if (checkout.kind === 'extend' && checkout.booking) {
      const b = bookings.find(x => x.id === checkout.booking!.id) || checkout.booking
      const spot = spots.find(s => s.id === b.spotId)
      const q = spot ? extensionQuote(spot, b, checkout.extendHours || 1, bookings) : null
      if (!q || !q.ok) { setToast(`❌ Extension no longer available: ${q?.reason || 'location removed'}`); setCheckout(null); setOtpStep(false); return }
      const updated = applyExtension(b, q, inv)
      setBookings(bookings.map(x => x.id === b.id ? updated : x))
      if (payMethod === 'Wallet') setWallet(wallet - checkout.amount)
      setPoints(points + q.pointsEarned)
      notify('⏰', 'Parking extended', `${b.spotName} slot ${b.slot} extended +${q.extraHours}h until ${q.newEnd.toLocaleString('en-IN', { day:'numeric', month:'short', hour:'numeric', minute:'2-digit' })}. Paid ${inr(checkout.amount)} via ${payMethod}. Invoice ${inv}.`)
      if (pass?.id === b.id) setPass(updated)
      bookingCodeMade = b.code
    }
    const pay: Payment = { id: pid, invoiceId: inv, userId: currentUser.id, userName: currentUser.name,
      label: checkout.label, amount: checkout.amount, method: payMethod, detail, status:'success', date: today(), bookingCode: bookingCodeMade, kind: checkout.kind }
    setPayments([pay, ...payments])
    setTxns([{ id: uid(), label: `${checkout.label} · ${payMethod} · ${inv}`, amount: checkout.kind==='topup' ? checkout.amount : -checkout.amount, date: today(), userId: currentUser.id, method: payMethod, status:'success', invoiceId: inv }, ...txns])
    setCheckout(null); setOtpStep(false); setInvoice(pay); setToast(`✅ Payment successful · ${inv}`)
  }
  function refundPayment(pay: Payment) {
    if (pay.status !== 'success') { setToast('❌ This payment has already been refunded'); return }
    if (pay.kind === 'topup' || pay.label === 'Wallet top-up') { setToast('❌ Wallet top-ups cannot be refunded to wallet'); return }
    setPayments(payments.map(x => x.id === pay.id ? { ...x, status:'refunded' } : x))
    if (pay.bookingCode && pay.kind !== 'extend') {
      const linked = bookings.find(b => b.code === pay.bookingCode && b.status === 'confirmed')
      if (linked) {
        setBookings(bookings.map(b => b.id === linked.id ? { ...b, status:'cancelled' } : b))
        setSpots(spots.map(sp => sp.id === linked.spotId ? updateVehicleSlots(sp, linked.vehicleType, { booked: vehicleSlots(sp, linked.vehicleType).booked - 1 }) : sp))
      }
      setPasses(passes.map(x => x.code === pay.bookingCode ? { ...x, status:'cancelled' } : x))
    }
    if (currentUser && pay.userId === currentUser.id) setWallet(wallet + pay.amount)
    else setUsers(us => us.map(u => u.id === pay.userId ? { ...u, wallet: u.wallet + pay.amount } : u))
    setTxns([{ id: uid(), label: `Refund ${pay.invoiceId} · ${pay.label}`, amount: pay.amount, date: today(), userId: pay.userId, method: pay.method, status:'refunded', invoiceId: pay.invoiceId }, ...txns])
    setToast(`↩️ Refunded ${inr(pay.amount)} to wallet`)
  }
  function cancel(b: Booking) {
    if (b.status !== 'confirmed') { setToast('❌ Only confirmed bookings can be cancelled'); return }
    const hrsBefore = (new Date(`${b.date}T${String(b.startHour).padStart(2, '0')}:00:00`).getTime() - Date.now()) / 36e5
    const refund = refundFor(b.amount, hrsBefore)
    setBookings(bookings.map(x => x.id === b.id ? { ...x, status: 'cancelled' } : x))
    if (!b.userId || b.userId === currentUser?.id) { setWallet(wallet + refund); setPoints(Math.max(0, points - b.pointsEarned)) }
    else setUsers(us => us.map(u => u.id === b.userId ? { ...u, wallet: u.wallet + refund, points: Math.max(0, u.points - b.pointsEarned) } : u))
    setTxns([{ id: uid(), label: `Refund ${b.code} · ${b.spotName}`, amount: refund, date: today(), userId: b.userId, status: refund >= b.amount ? 'refunded' : 'pending' }, ...txns])
    setSpots(spots.map(s => s.id === b.spotId ? updateVehicleSlots(s, b.vehicleType, { booked: vehicleSlots(s, b.vehicleType).booked - 1 }) : s))
    if (b.paymentId && refund > 0) setPayments(payments.map(x=>x.id===b.paymentId?{...x,status: refund >= b.amount ? 'refunded' : 'partially-refunded'}:x))
    notify('↩️', 'Booking cancelled', `${b.spotName} refunded ${inr(refund)} to wallet.`)
    setToast(`✅ Cancelled. Refund ${inr(refund)} to wallet.`)
  }
  function extend(b: Booking) {
    if (!requireLogin()) return
    setExtendHours(1); setExtendFor(b)
  }
  function confirmExtend() {
    if (!extendFor) return
    const spot = spots.find(s => s.id === extendFor.spotId); if (!spot) { setToast('❌ Location no longer available'); return }
    const live = bookings.find(x => x.id === extendFor.id) || extendFor
    const q = extensionQuote(spot, live, extendHours, bookings)
    if (!q.ok) { setToast(`❌ ${q.reason}`); return }
    setPayMethod(wallet >= q.amount ? 'Wallet' : 'UPI'); setOtpStep(false); setOtpInput('')
    setExtendFor(null)
    setCheckout({ kind:'extend', amount: q.amount, label: `Extend ${live.code} +${extendHours}h · ${live.spotName}`, booking: live, extendHours })
  }
  const slotDetail = (b: Booking) => b.slotAttributes?.length ? ` · ${slotPriorityLabel(b.slotPriority)} · ${b.slotAttributes.join(' · ')}` : ''
  const endLabel = (b: Booking) => bookingEnd(b).toLocaleString('en-IN', { day:'numeric', month:'short', hour:'numeric', minute:'2-digit' })
  function addReview() {
    if (!selected || !reviewText.trim()) { setToast('Write a short review first'); return }
    if (reviews.some(r => r.spotId === selected.id && r.author === currentUser?.name)) { setToast('⭐ You already reviewed this location'); return }
    setReviews([{ id: uid(), spotId: selected.id, author: currentUser?.name || 'You', rating: reviewRating, text: reviewText.trim().slice(0, 500), date: today(), helpful: 0 }, ...reviews])
    setSpots(spots.map(s => s.id === selected.id
      ? { ...s, reviews: s.reviews + 1, rating: Math.round(((s.rating * s.reviews + reviewRating) / (s.reviews + 1)) * 10) / 10 } : s))
    setPoints(points + 20); setReviewText(''); setToast('⭐ Review posted. +20 loyalty points!')
  }
  function addLocation() {
    if (!newLoc.name.trim() || !newLoc.address.trim()) { setToast('❌ Enter location name and address'); return }
    if (VEHICLE_TYPES.every(v => newCfg[v].total <= 0)) { setToast('❌ Add slots for at least one vehicle type'); return }
    const spot = createSpot({ ...newLoc, area: newLoc.area || newLoc.name, slotConfig: newCfg, peak: newPeak }, 'loc-' + uid())
    setSpots([...spots, spot]); setAdminSpot(spot.id); setAdminTab('locations')
    setNewLoc({ ...newLoc, name:'', area:'', address:'' }); setNewCfg(blankCfg()); setNewPeak(defaultPeak())
    notify('🅿️','New location added',`${spot.name} is now live with ${spot.totalSlots} slots.`)
    setToast(`✅ Location added: ${spot.name} · ${spot.totalSlots} slots — users can book it now`)
  }
  const patchAdminVehicle = (v: VehicleType, patch: Partial<VehicleSlotConfig>) =>
    setSpots(spots.map(x => x.id === admin.id ? updateVehicleSlots(x, v, patch) : x))
  const patchAdminPeak = (patch: Partial<PeakConfig>) =>
    setSpots(spots.map(x => x.id === admin.id ? ensureSpotConfig({ ...x, peak: { ...x.peak, ...patch } }) : x))
  
  function saveLocationEdit() {
    if (!locForm.name.trim() || !locForm.address.trim()) { setToast('❌ Location name and address required'); return }
    setSpots(spots.map(x => x.id === admin.id ? { ...x, ...locForm, name: locForm.name.trim(),
      area: locForm.area.trim() || locForm.name.trim(), address: locForm.address.trim(),
      amenities: locForm.amenities.split(',').map(a => a.trim()).filter(Boolean) } : x))
    setToast(`✅ Location updated: ${locForm.name}`)
  }
  function deleteLocation() {
    if (!window.confirm(`Delete location "${admin.name}"? Existing bookings stay in history.`)) return
    const rest = spots.filter(x => x.id !== admin.id)
    setSpots(rest); if (rest[0]) setAdminSpot(rest[0].id)
    setToast(`🗑️ Deleted location ${admin.name}`)
  }
  function openNewSlot(offset: number) {
    const idx = nextSlotIndex(admin, adminVehicle) + offset
    setSlotEditor({ isNew: true, offset, slotId: slotIdFor(admin, adminVehicle, idx), vehicle: adminVehicle,
      label: '', premiumPerHour: 0, evCharger: adminVehicle === 'EV Car', covered: admin.type !== 'Open',
      cctv: admin.amenities.includes('CCTV'), wide: false, nearEntry: false, status: 'free' })
  }
  function openEditSlot(slot: ParkingSlot) {
    setSlotEditor({ isNew: false, offset: 0, slotId: slot.id, vehicle: adminVehicle, label: slot.label,
      premiumPerHour: slot.premiumPerHour, evCharger: slot.evCharger, covered: slot.covered, cctv: slot.cctv,
      wide: slot.wide, nearEntry: slot.nearEntry,
      status: slot.status === 'free' ? 'free' : slot.status })
  }
  function saveSlotEditor() {
    if (!slotEditor) return
    const ed = slotEditor
    const edit = { label: ed.label.trim() || undefined, premiumPerHour: ed.premiumPerHour,
      evCharger: ed.evCharger, covered: ed.covered, cctv: ed.cctv, wide: ed.wide, nearEntry: ed.nearEntry,
      blocked: ed.status === 'blocked', occupied: ed.status === 'occupied', deleted: false }
    if (ed.isNew) {
      const idx = nextSlotIndex(admin, ed.vehicle) + ed.offset
      const slotId = slotIdFor(admin, ed.vehicle, idx)
      const deleted = Object.entries(admin.slotEdits || {})
        .filter(([id, e]) => e.deleted && id.startsWith(`${admin.id}:${ed.vehicle}:`)).length
      const newTotal = idx + 1 - deleted
      const cfg = vehicleSlots(admin, ed.vehicle)
      let spot = applySlotEdit(admin, slotId, edit)
      spot = updateVehicleSlots(spot, ed.vehicle, { total: newTotal,
        booked: cfg.booked + (ed.status === 'occupied' ? 1 : 0),
        blocked: cfg.blocked + (ed.status === 'blocked' ? 1 : 0) })
      setSpots(spots.map(x => x.id === admin.id ? spot : x)); setAdminVehicle(ed.vehicle)
      setToast(`✅ Slot added in empty space: ${ed.label.trim() || slotId} (${ed.vehicle})`)
    } else {
      const cur = slotLayout(admin, ed.vehicle, bookings).find(x => x.id === ed.slotId)
      const cfg = vehicleSlots(admin, ed.vehicle)
      let spot = applySlotEdit(admin, ed.slotId, edit)
      spot = updateVehicleSlots(spot, ed.vehicle, {
        booked: cfg.booked + (ed.status === 'occupied' ? 1 : 0) - (cur?.status === 'occupied' ? 1 : 0),
        blocked: cfg.blocked + (ed.status === 'blocked' ? 1 : 0) - (cur?.status === 'blocked' ? 1 : 0) })
      setSpots(spots.map(x => x.id === admin.id ? spot : x))
      setToast(`✅ Slot updated: ${ed.label || ed.slotId}`)
    }
    setSlotEditor(null)
  }
  function deleteSlot() {
    if (!slotEditor || slotEditor.isNew) return
    if (!window.confirm(`Delete slot ${slotEditor.label}?`)) return
    const cur = slotLayout(admin, slotEditor.vehicle, bookings).find(x => x.id === slotEditor.slotId)
    const cfg = vehicleSlots(admin, slotEditor.vehicle)
    let spot = applySlotEdit(admin, slotEditor.slotId, { deleted: true, blocked: false, occupied: false })
    spot = updateVehicleSlots(spot, slotEditor.vehicle, { total: Math.max(0, cfg.total - 1),
      booked: cfg.booked - (cur?.status === 'occupied' ? 1 : 0),
      blocked: cfg.blocked - (cur?.status === 'blocked' ? 1 : 0) })
    setSpots(spots.map(x => x.id === admin.id ? spot : x)); setSlotEditor(null)
    setToast(`🗑️ Slot deleted: ${slotEditor.label}`)
  }
  function addOwnerSpace() {
    if (!currentUser) return
    if (!ownerForm.name.trim() || !ownerForm.address.trim()) { setToast('❌ Enter parking name and address'); return }
    const cfg = blankCfg()
    VEHICLE_TYPES.forEach(v => { cfg[v] = { total: v === ownerForm.vehicle ? Math.max(1, ownerForm.slots) : 0, booked: 0, blocked: 0,
      pricePerHour: v === ownerForm.vehicle ? Math.max(5, ownerForm.price) : cfg[v].pricePerHour } })
    const spot = createSpot({ name: ownerForm.name, area: ownerForm.area || ownerForm.name, address: ownerForm.address,
      zone: ownerForm.zone, type: 'Open', amenities: ['CCTV','Security'], image: '🏠', distanceKm: 2,
      monthlyPass: ownerForm.monthlyPass, x: ownerForm.zone === 'Dharwad' ? 25 : 70, y: ownerForm.zone === 'Dharwad' ? 30 : 70,
      slotConfig: cfg, peak: defaultPeak(), ownerId: currentUser.id, ownerName: currentUser.name }, 'own-' + uid())
    setSpots([...spots, spot]); setOwnerForm({ ...ownerForm, name:'', area:'', address:'' })
    notify('🏠','Parking space listed',`${spot.name} is live with ${spot.totalSlots} ${ownerForm.vehicle} slots.`)
    setToast(`✅ Your parking space is live: ${spot.name}`)
  }
  function resetDemo() {
    localStorage.clear(); setSpots(seedSpots); setBookings([]); setReviews(seedReviews); setWallet(500); setPoints(100)
    setFavourites([]); setNotices(seedNotices); setHelped([])
    setTxns([{ id: 't0', label: 'Welcome bonus', amount: 500, date: today() }]); setUsers(seedUsers); setPayments([]); setPasses([])
    setTickets([]); setChat([]); setSettings(defaultSettings()); setSelected(null); setCheckout(null); setView('home'); setSessionId(''); setToast('Demo data reset')
  }
  const myBookings = isAdmin ? bookings : bookings.filter(b => currentUser && b.userId === currentUser.id)
  const shownBookings = myBookings.filter(b => bookingTab === 'cancelled' ? b.status === 'cancelled'
    : bookingTab === 'past' ? b.status === 'completed' || (b.status === 'confirmed' && b.date < today())
    : b.status === 'confirmed' && b.date >= today())
  const admin = spots.find(s => s.id === adminSpot) || spots[0]
  useEffect(() => { if (admin) setLocForm({ name: admin.name, area: admin.area, address: admin.address,
    zone: admin.zone, type: admin.type, image: admin.image, distanceKm: admin.distanceKm,
    monthlyPass: admin.monthlyPass, amenities: admin.amenities.join(', ') }) }, [adminSpot]) // eslint-disable-line
  const maxDay = Math.max(1, ...stats.byDay.map(d => d.amount))
  const maxHour = Math.max(1, ...stats.byHour)

  const authCard = <>
        <div className="eyebrow">Secure access</div><h2>{authMode==='login' ? 'Welcome back' : 'Create your account'}</h2><p className="authsub">{authMode==='login' ? 'Sign in to manage bookings, wallet and passes.' : 'Join ParkEasy and get a ₹500 wallet bonus.'}</p>
        <div className="topup">
          <button type="button" className={authMode==='login'?'chip active':'chip'} onClick={()=>setAuthMode('login')}>Login</button>
          <button type="button" className={authMode==='signup'?'chip active':'chip'} onClick={()=>setAuthMode('signup')}>Sign up</button>
        </div>
        <form onSubmit={e => { e.preventDefault(); authMode==='login' ? doLogin() : doSignup() }}>
        <div className="form" style={{display:'grid'}}>
          {authMode==='signup' && <label>Full name<input value={authForm.name} onChange={e=>setAuthForm({...authForm,name:e.target.value})} placeholder="Your name" autoComplete="name" /></label>}
          <label>Email<input type="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} autoComplete="email" /></label>
          {authMode==='signup' && <label>Phone<input value={authForm.phone} onChange={e=>setAuthForm({...authForm,phone:e.target.value})} placeholder="9876543210" autoComplete="tel" /></label>}
          <label>Password<input type="password" value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="••••••••" autoComplete={authMode==='login' ? 'current-password' : 'new-password'} /></label>
          {authMode==='signup' && <label>Referral code (optional, both earn {REFERRAL_POINTS} pts)<input value={authForm.referral} onChange={e=>setAuthForm({...authForm,referral:e.target.value})} placeholder="PE-UDAY-XXXX" /></label>}
          {authMode==='signup' && <label>Account type<select value={authForm.role} onChange={e=>setAuthForm({...authForm,role:e.target.value as Role})}>
            <option value="user">User</option><option value="owner">Parking owner</option></select></label>}
        </div>
        <button type="submit" className="primary big">{authMode==='login'?'Login':'Create account & get ₹500 bonus'}</button>
        </form>
        <div className="quote"><div><span>Demo user</span><b>user@parkeasy.in / user123</b></div>
          <div><span>Demo admin</span><b>admin@parkeasy.in / admin123</b></div>
          <div><span>Demo owner</span><b>owner@parkeasy.in / owner123</b></div></div>
        <div className="topup">
          <button type="button" onClick={()=>{const u=authenticate(users,'user@parkeasy.in','user123'); if(u)loginAs(u)}}>One-tap user login</button>
          <button type="button" onClick={()=>{const u=authenticate(users,'admin@parkeasy.in','admin123'); if(u)loginAs(u)}}>One-tap admin login</button>
          <button type="button" onClick={()=>{const u=authenticate(users,'owner@parkeasy.in','owner123'); if(u)loginAs(u)}}>One-tap owner login</button>
        </div>
        <p className="muted">Local demo accounts stored in your browser. No real credentials leave this device.</p>
  </>

  if (!currentUser) return <div className={theme === 'light' ? 'app light' : 'app'}>
    <header>
      <div className="brand"><span className="logo">P</span><div><strong>ParkEasy</strong><small>{tr(lang,'tagline')}</small></div></div>
      <nav>
        <select value={lang} onChange={e => setLang(e.target.value as Lang)} aria-label="Language">
          {LANGS.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
      </nav>
    </header>
    {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    <main className="authgate">
      <section className="authhero">
        <div className="eyebrow">Hubli–Dharwad smart parking</div>
        <h1>{tr(lang,'heroTitle')}</h1>
        <p className="lead">Reserve the right slot before you arrive — live availability, transparent dynamic pricing, QR entry passes, wallet payments and loyalty rewards.</p>
        <div className="trustrow" aria-label="Trust and security">
          <span>Secure login</span><span>Transparent pricing</span><span>Instant refunds</span><span>CCTV locations</span>
        </div>
        <div className="landstats">
          <div><strong>{spots.length}</strong><small>Locations</small></div>
          <div><strong>{spots.reduce((a,s)=>a+available(s),0)}</strong><small>Slots free now</small></div>
          <div><strong>4.5★</strong><small>Avg. rating</small></div>
          <div><strong>24×7</strong><small>Support</small></div>
        </div>
        <div className="howitworks">
          <h3>How it works</h3>
          <ol>
            <li><b>Find</b><span>Search Hubli or Dharwad and compare live prices.</span></li>
            <li><b>Reserve</b><span>Choose your exact slot by priority and pay by UPI, card or wallet.</span></li>
            <li><b>Park</b><span>Show your QR entry pass, extend anytime, earn loyalty points.</span></li>
          </ol>
        </div>
        <div className="testimonials">
          <figure><blockquote>“Booked near SDMCET in under a minute. The exact slot selection is genuinely useful.”</blockquote><figcaption>Priya S. · Dharwad · Demo testimonial</figcaption></figure>
          <figure><blockquote>“Peak pricing is shown before booking, and extending from my phone saved a trip back.”</blockquote><figcaption>Rahul M. · Hubballi · Demo testimonial</figcaption></figure>
        </div>
        <p className="muted accessnote">Login or sign up to access locations, booking, wallet and dashboards.</p>
      </section>
      <section className="authcard">{authCard}</section>
    </main>
    <footer className="sitefooter"><div><strong>ParkEasy</strong><p>Smart parking for Hubli–Dharwad.</p></div><div><strong>Product</strong><p>Live availability · Monthly passes<br/>Owner spaces · Loyalty rewards</p></div><div><strong>Support</strong><p>Login for Help Centre, tickets & chat<br/>24×7 in-app support</p></div><div><strong>Built by</strong><p>Uday Belavadi<br/>SDMCET, Batch of 2027</p></div></footer>
  </div>

  return <div className={theme === 'light' ? 'app light' : 'app'}>
    <header>
      <div className="brand"><span className="logo">P</span><div><strong>ParkEasy</strong><small>{tr(lang,'tagline')}</small></div></div>
      <nav>
        <button className={view === 'home' ? 'active' : ''} onClick={() => setView('home')}>{tr(lang,'find')}</button>
        {currentUser && <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}>{tr(lang,'dashboard')}</button>}
        <button className={view === 'bookings' ? 'active' : ''} onClick={() => requireLogin() && setView('bookings')}>{tr(lang,'bookings')}</button>
        <button className={view === 'wallet' ? 'active' : ''} onClick={() => requireLogin() && setView('wallet')}>{inr(wallet)} · {tier.icon} {points} pts</button>
        {currentUser && <button className={view === 'payments' ? 'active' : ''} onClick={() => setView('payments')}>{tr(lang,'payments')}</button>}
        {isOwner && <button className={view === 'owner' ? 'active' : ''} onClick={() => setView('owner')}>{tr(lang,'owner')}</button>}
        <button className={view === 'support' ? 'active' : ''} onClick={() => setView('support')}>Support</button>
        <button className={view === 'alerts' ? 'active' : ''} onClick={() => setView('alerts')}>{tr(lang,'alerts')}{unread ? ` (${unread})` : ''}</button>
        <select value={lang} onChange={e => setLang(e.target.value as Lang)} aria-label="Language">
          {LANGS.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
        {isAdmin && <button className={view === 'admin' ? 'active' : ''} onClick={() => setView('admin')}>Admin</button>}
        {currentUser
          ? <><span className="badge blue">{currentUser.role === 'admin' ? '🛠️' : '👤'} {currentUser.name}</span>
              {isAdmin && <button onClick={() => setView(view === 'admin' ? 'dashboard' : 'admin')}>Switch to {view === 'admin' ? 'user' : 'admin'} view</button>}
              <button onClick={logout}>Logout</button></>
          : <button className="primary" onClick={() => setShowAuth(true)}>{tr(lang,'login')}</button>}
      </nav>
    </header>
    {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}

    {(settings.announcement || settings.maintenance) && <div className="banner">
      {settings.maintenance ? `🛠️ ${settings.maintenanceMessage}` : `📢 ${settings.announcement}`}
      {settings.supportEmail ? <span> · Support: {settings.supportEmail}</span> : null}</div>}
    {view === 'home' && <>
      <section className="hero">
        <h1>{tr(lang,'heroTitle')}</h1>
        <p>Live availability, dynamic pricing, QR entry passes, wallet payments and loyalty rewards across {spots.length} Hubli–Dharwad {tr(lang,'locations')} — {spots.reduce((a, s) => a + available(s), 0)} {tr(lang,'slotsFree')} right now.</p>
        <div className="searchwrap">
          <div className="searchbar">
            <input placeholder={tr(lang,'search')} value={q}
              onChange={e => { setQ(e.target.value); setShowSug(true) }} onFocus={() => setShowSug(true)}
              onBlur={() => setTimeout(() => setShowSug(false), 150)} aria-label="Search parking" />
            <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort">
              <option value="distance">Nearest first</option><option value="price">Cheapest first</option>
              <option value="rating">Top rated</option><option value="availability">Most slots free</option>
              <option value="value">Best value</option>
            </select>
          </div>
          {showSug && sug.length > 0 && <div className="suggestions">
            {sug.map(s => <button key={s} onMouseDown={() => setQ(s)}>🔎 {s}</button>)}
          </div>}
        </div>
        <div className="vehicles">
          <button className={!vehicleF ? 'chip active' : 'chip'} onClick={() => setVehicleF('')}>All vehicles</button>
          {VEHICLES.map(v => <button key={v.type} className={vehicleF === v.type ? 'chip active' : 'chip'}
            onClick={() => setVehicleF(vehicleF === v.type ? '' : v.type)}>{v.icon} {v.type}</button>)}
        </div>
        <div className="filters">
          <label>Max {inr(maxPrice)}/hr <input type="range" min={10} max={120} step={5} value={maxPrice} onChange={e => setMaxPrice(+e.target.value)} /></label>
          <label className="check"><input type="checkbox" checked={onlyAvail} onChange={e => setOnlyAvail(e.target.checked)} /> Only available</label>
          <label className="check"><input type="checkbox" checked={favOnly} onChange={e => setFavOnly(e.target.checked)} /> ❤️ Favourites</label>
          <select value={typeF} onChange={e => setTypeF(e.target.value)} aria-label="Parking type">
            <option value="">All types</option><option>Covered</option><option>Open</option><option>Basement</option></select>
          <select value={zoneF} onChange={e => setZoneF(e.target.value)} aria-label="Zone">
            <option value="">All zones</option>{zones.map(z => <option key={z}>{z}</option>)}</select>
          <select value={amenityF} onChange={e => setAmenityF(e.target.value)} aria-label="Amenity">
            <option value="">Any amenity</option>{AMENITIES.map(a => <option key={a}>{a}</option>)}</select>
          <select value={minRating} onChange={e => setMinRating(+e.target.value)} aria-label="Minimum rating">
            <option value={0}>Any rating</option><option value={4.3}>4.3★ & up</option><option value={4.5}>4.5★ & up</option></select>
          <span>{results.length} location{results.length !== 1 ? 's' : ''} found</span>
          <label className="check"><input type="checkbox" checked={checkAvail} onChange={e => setCheckAvail(e.target.checked)} /> 📅 Check date/time availability</label>
          {checkAvail && <><input type="date" min={today()} value={availDate} onChange={e => setAvailDate(e.target.value)} aria-label="Availability date" />
            <select value={availHour} onChange={e => setAvailHour(+e.target.value)} aria-label="Availability start hour">
              {Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select>
            <select value={availHours} onChange={e => setAvailHours(+e.target.value)} aria-label="Availability duration">
              {[1,2,3,4,6,8,12,24].map(h=><option key={h} value={h}>{h}h</option>)}</select></>}
          <button onClick={() => setMapMode(!mapMode)}>{mapMode ? '🗺️ Hide map' : '🗺️ Show map'}</button>
        </div>
      </section>

      {cheapAlert && cheapest.cheapest && <section className="cheapbar">
        <span>🏆 <b>Cheapest nearby:</b> {cheapest.cheapest.spot.name} · {vehicleF || 'Car'} {inr(cheapest.cheapest.perHour)}/hr now
          · {cheapest.cheapest.free} free · {cheapest.cheapest.distanceKm} km
          {cheapest.rows[1] ? ` · next ${cheapest.rows[1].spot.name} ${inr(cheapest.rows[1].perHour)}/hr` : ''}</span>
        <span className="rowactions"><button className="primary" onClick={() => openSpot(cheapest.cheapest!.spot)}>Book cheapest</button>
        <button onClick={() => { notify('💸','Cheapest parking alert', cheapest.alert); setToast('🔔 Cheapest-nearby alert saved to notifications') }}>🔔 Alert me</button>
        <button onClick={() => setCheapAlert(false)}>Hide</button></span>
      </section>}
      {!cheapAlert && <p className="muted mapnote"><button className="link" onClick={() => setCheapAlert(true)}>💸 Show cheapest nearby alert</button></p>}
      {mapMode && <section className="mapwrap">
        <div className="citymap" role="img" aria-label="Map of Hubli Dharwad parking locations">
          <div className="road h" style={{ top: '40%' }} /><div className="road h" style={{ top: '72%' }} />
          <div className="road v" style={{ left: '45%' }} /><div className="road v" style={{ left: '64%' }} />
          <span className="maplabel" style={{ left: '4%', top: '6%' }}>DHARWAD · SDMCET · KU</span>
          <span className="maplabel" style={{ right: '4%', top: '88%' }}>HUBBALLI · KLE TECH · CBT</span>
          <span className="maplabel" style={{ left: '42%', top: '48%' }}>PB ROAD →</span>
          <span className="you" style={{ left: '30%', top: '36%' }} title="You are here (Dharwad)">📍</span>
          {results.map(s => <button key={s.id} className={available(s) > 0 ? 'pin' : 'pin full'}
            style={{ left: s.x + '%', top: s.y + '%' }} title={`${s.name} — ${available(s)} free`}
            onClick={() => openSpot(s)}>{s.image}<small>{available(s)}</small></button>)}
        </div>
        <p className="muted mapnote">Tap a pin to book. Number = slots free. 🔴 full · 📍 you</p>
      </section>}

      <main className="grid">
        {results.map(s => { const av = vehicleF ? vehicleAvailable(s, vehicleF) : available(s); const dyn = dynamicPrice(s, new Date().getHours(), vehicleF || 'Car')
          const atTime = availabilityAt(s, vehicleF || 'Car', bookings, availDate, availHour, availHours)
          return <article key={s.id} className="card">
          <div className="spotphoto" style={{ background: spotGradient(s) }} role="img" aria-label={`${s.name} photo placeholder`}>
            <span>{s.image}</span><small>{s.area} · {s.city}</small></div>
          <div className="cardtop"><span className="emoji">{s.image}</span>
            {cheapest.cheapest?.spot.id === s.id && <span className="badge gold">🏆 Cheapest</span>}
            <span className={av > 0 ? 'badge green' : 'badge red'}>{av > 0 ? `${av} ${vehicleF || ''} slots free` : `${vehicleF || ''} Full`}</span>
            <button className="fav" aria-label="Toggle favourite" onClick={() => toggleFav(s.id, s.name)}>{favourites.includes(s.id) ? '❤️' : '🤍'}</button></div>
          <h3>{s.name}</h3><p className="muted">📍 {s.address} · {s.distanceKm} km · {s.zone} zone</p>
          <p>⭐ {s.rating} <span className="muted">({s.reviews} reviews)</span> · {s.type} · clearance {s.clearanceM}m</p>
          <div className="amen">{s.amenities.map(a => <span key={a}>{a}</span>)}</div>
          {s.vehicles.map(v => { const c = vehicleSlots(s, v); const d = dynamicPrice(s, new Date().getHours(), v)
            return <span key={v} className={vehicleAvailable(s, v) > 0 ? 'vchip' : 'vchip full'}>
              {VEHICLES.find(x => x.type === v)?.icon} {v}: {vehicleAvailable(s, v)}/{c.total} free · {inr(d.perHour)}/hr{d.peak ? ' 🔥' : ''}</span> })}
          <p className="muted">{peakLabel(s)}{s.ownerName ? ` · 🏠 by ${s.ownerName}` : ''}</p>
          {checkAvail && <p className={atTime.available ? 'pos' : 'neg'}>📅 {availDate} {availHour}:00 for {availHours}h: {atTime.free}/{atTime.total} {vehicleF || 'Car'} slots free</p>}
          <p><a href={directionsUrl(s)} target="_blank" rel="noreferrer">🧭 {tr(lang,'directions')} (Google Maps)</a>
            {' · '}🎫 {tr(lang,'monthlyPass')} {inr(monthlyPassQuote(s, vehicleF || 'Car').amount)}/month</p>
          <div className="occ"><div style={{ width: occupancy(s) + '%' }} /></div>
          <p className="muted">{occupancy(s)}% occupied · {s.bookedSlots}/{s.totalSlots} slots{s.blockedSlots ? ` · ${s.blockedSlots} blocked` : ''}</p>
          <div className="cardfoot"><div><strong>{inr(dyn.perHour)}<small>/hr now</small></strong>
            <small className="dyn">{vehicleF || 'Car'} · {dyn.reason} · base {inr(dyn.basePerHour)}/hr · monthly {inr(s.monthlyPass)}</small></div>
            <button className="primary" disabled={av === 0} onClick={() => { openSpot(s); if (vehicleF) setVehicleType(vehicleF) }}>{av === 0 ? tr(lang,'full') : tr(lang,'bookNow')}</button></div>
        </article> })}
        {results.length === 0 && <p className="empty">No spots match these filters. Try widening price or clearing a filter.</p>}
      </main>
    </>}

    {view === 'bookings' && <main className="page"><h2>🎟️ My bookings</h2>
      <div className="topup">{(['upcoming', 'past', 'cancelled'] as const).map(t =>
        <button key={t} className={bookingTab === t ? 'chip active' : 'chip'} onClick={() => setBookingTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
      {shownBookings.length === 0 && <p className="empty">Nothing here yet. <button className="link" onClick={() => setView('home')}>Find parking →</button></p>}
      {shownBookings.map(b => <article key={b.id} className="rowcard">
        <div className="grow"><strong>{b.spotName}</strong> <span className="badge blue">{b.code}</span>
          <p className="muted">{VEHICLES.find(v => v.type === b.vehicleType)?.icon} {b.vehicle} · slot <b>{b.slot}</b>{slotDetail(b)} · {b.date} · {b.startHour}:00 → ends {endLabel(b)} ({b.hours}h{b.extensions?.length ? `, extended +${b.extensions.reduce((a,e)=>a+e.hours,0)}h` : ''}) · {inr(b.amount)}{b.discount ? ` (saved ${inr(b.discount)})` : ''} · +{b.pointsEarned} pts{b.recurrence && b.recurrence !== 'once' ? ` · 📆 ${b.recurrence} series` : ''}{addOnLabel(b.addOns) ? ` · ${addOnLabel(b.addOns)}` : ''}</p></div>
        <span className={b.status === 'confirmed' ? 'badge green' : 'badge red'}>{b.status}</span>
        {b.status === 'confirmed' && <>
          <button onClick={() => setPass(b)}>📱 Entry pass</button>
          <button onClick={() => askSupport('Lost my vehicle')}>🚗 Lost vehicle?</button>
          <button className="primary" onClick={() => extend(b)}>⏰ Extend time</button>
          <button className="danger" onClick={() => cancel(b)}>Cancel & refund</button></>}
      </article>)}
      <p className="muted">Refund policy: full refund 2+ hours before start, 50% within 2 hours. Loyalty points from a cancelled booking are reversed.</p>
    </main>}

    {view === 'wallet' && <main className="page"><h2>👛 Wallet & loyalty</h2>
      <div className="balance"><small>Wallet balance</small><strong>{inr(wallet)}</strong>
        <small>{tier.icon} {tier.name} member · {points} points ({inr(Math.floor(points / 100) * 10)} value)
          {tier.next ? ` · ${tier.next - points} pts to next tier` : ' · top tier!'}</small>
        <div className="occ light"><div style={{ width: Math.min(100, tier.next ? points / tier.next * 100 : 100) + '%' }} /></div></div>
      <div className="topup">{[100, 200, 500, 1000].map(n =>
        <button key={n} className={topup === n ? 'chip active' : 'chip'} onClick={() => setTopup(n)}>{inr(n)}</button>)}
        <button className="primary" onClick={() => { setPayMethod('UPI'); setOtpStep(false); setCheckout({kind:'topup', amount: topup, label:'Wallet top-up'}) }}>Add money{topup >= 500 ? ' (+5% cashback)' : ''}</button></div>
      <h3>How points work</h3>
      <p className="muted">Earn 1 point per ₹10 booked, 20 points per review. Redeem 100 points = ₹10 off at booking. Tiers: 🥉 Bronze → 🥈 Silver (400) → 🥇 Gold (1000) → 💎 Platinum (2000).</p>
      <h3>Transactions</h3>
      {txns.filter(t => isAdmin || t.userId === currentUser?.id).map(t => <div key={t.id} className="txn"><span>{t.label}<small>{t.date}</small></span>
        <strong className={t.amount >= 0 ? 'pos' : 'neg'}>{t.amount >= 0 ? '+' : '−'}{inr(Math.abs(t.amount))}</strong></div>)}
    </main>}


    {view === 'dashboard' && currentUser && <main className="page dashpage">
      {(() => { const s = userStats(bookings, payments, currentUser.id)
        const upcoming = bookings.filter(b => b.userId === currentUser.id && b.status === 'confirmed')
        const next = upcoming[0]
        const favSpots = spots.filter(x => favourites.includes(x.id))
        const initials = currentUser.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
        const tabs = [
          ['overview', '📊 Overview'], ['bookings', `🎟️ Bookings${upcoming.length ? ` (${upcoming.length})` : ''}`],
          ['favourites', `❤️ Favourites${favSpots.length ? ` (${favSpots.length})` : ''}`],
          ['alerts', `🔔 Notifications${unread ? ` (${unread})` : ''}`], ['profile', '👤 Profile'],
        ] as const
        return <div className="dashlayout">
          <aside className="dashside">
            <div className="dashuser"><span className="avatar">{initials}</span>
              <div><strong>{currentUser.name}</strong><small>{currentUser.email}</small>
              <span className="badge blue">{tier.icon} {tier.name} member</span></div></div>
            <nav className="dashnav" aria-label="Dashboard sections">
              {tabs.map(([id, label]) => <button key={id}
                className={dashTab === id ? 'dashlink active' : 'dashlink'}
                onClick={() => setDashTab(id)}>{label}</button>)}
              <button className="dashlink" onClick={() => setView('wallet')}>👛 Wallet & top-up</button>
              <button className="dashlink" onClick={() => setView('payments')}>💳 Payments & invoices</button>
              {isAdmin && <button className="dashlink" onClick={() => setView('admin')}>Admin panel</button>}
            </nav>
            <div className="sidewallet"><small>Wallet balance</small><strong>{inr(wallet)}</strong>
              <small>{points} loyalty points · {inr(Math.floor(points / 100) * 10)} value</small>
              <button className="primary" onClick={() => setView('wallet')}>Add money</button></div>
          </aside>

          <section className="dashmain">
            <div className="dashhead"><div>
              <h2>Hi, {currentUser.name.split(' ')[0]} 👋</h2>
              <p className="muted">{next ? `Your next parking is at ${next.spotName}.` : 'No active booking — find a spot in seconds.'}</p></div>
              <button className="primary" onClick={() => setView('home')}>🔍 Book parking</button></div>

            {dashTab === 'overview' && <>
              <div className="statgrid">
                <div className="statcard"><span>🎟️</span><strong>{s.upcoming}</strong><small>Active bookings</small></div>
                <div className="statcard"><span>👛</span><strong>{inr(wallet)}</strong><small>Wallet balance</small></div>
                <div className="statcard"><span>{tier.icon}</span><strong>{points} pts</strong>
                  <small>{tier.name}{tier.next ? ` · ${tier.next - points} to next tier` : ' · top tier'}</small></div>
                <div className="statcard"><span>💳</span><strong>{inr(s.spent)}</strong><small>Total paid · {s.total} bookings</small></div>
              </div>

              <section className="panel">
                <div className="panelhead"><h3>Next booking</h3>
                  {upcoming.length > 0 && <button className="link" onClick={() => setDashTab('bookings')}>View all →</button>}</div>
                {next ? <article className="nextcard"><div className="grow">
                    <strong>{next.spotName}</strong> <span className="badge green">confirmed</span>
                    <p className="muted">Slot <b>{next.slot}</b>{slotDetail(next)} · {next.vehicle} ({next.vehicleType})</p>
                    <p className="muted">📅 {next.date} · {next.startHour}:00 → ends {endLabel(next)} · {next.hours}h · {inr(next.amount)} via {next.paymentMethod || 'Wallet'} · {next.code}</p></div>
                    <div className="rowactions"><button onClick={() => setPass(next)}>📱 Entry pass</button>
                    <button className="primary" onClick={() => extend(next)}>⏰ Extend time</button></div></article>
                  : <div className="emptystate"><p>No active bookings yet.</p>
                    <button className="primary" onClick={() => setView('home')}>Find parking</button></div>}
              </section>

              <div className="dashcols">
                <section className="panel"><div className="panelhead"><h3>👛 Wallet & loyalty</h3>
                  <button className="link" onClick={() => setView('wallet')}>Open →</button></div>
                  <p className="bigamount">{inr(wallet)}</p>
                  <p className="muted">{tier.icon} {tier.name} · {points} points ({inr(Math.floor(points / 100) * 10)} off value)</p>
                  <div className="occ"><div style={{ width: Math.min(100, tier.next ? points / tier.next * 100 : 100) + '%' }} /></div>
                  <p className="muted">{tier.next ? `${tier.next - points} points to the next tier` : 'Top tier reached 🎉'}</p></section>
                <section className="panel"><div className="panelhead"><h3>❤️ Favourites</h3>
                  {favSpots.length > 0 && <button className="link" onClick={() => setDashTab('favourites')}>View all →</button>}</div>
                  {favSpots.slice(0, 3).map(x => <div key={x.id} className="minirow">
                    <span>{x.image} <b>{x.name}</b><small>{available(x)} free · Car {inr(dynamicPrice(x, new Date().getHours(), 'Car').perHour)}/hr now</small></span>
                    <button className="primary" onClick={() => openSpot(x)}>Book</button></div>)}
                  {favSpots.length === 0 && <p className="muted">Tap 🤍 on any location to save it here for one-tap booking.</p>}</section>
              </div>

              {passes.filter(x => x.userId === currentUser.id && x.status === 'active').length > 0 &&
              <section className="panel"><div className="panelhead"><h3>🎫 {tr(lang,'monthlyPass')}</h3></div>
                {passes.filter(x => x.userId === currentUser.id && x.status === 'active').map(x =>
                  <div key={x.id} className="minirow"><span>🎫 <b>{x.spotName}</b> · {x.code}
                    <small>{x.vehicle} ({x.vehicleType}) · valid {x.startDate} → {x.validUntil} · {inr(x.amount)}</small></span>
                    <span className="badge green">active</span></div>)}</section>}
              <section className="panel"><div className="panelhead"><h3>🔔 Latest notifications</h3>
                <button className="link" onClick={() => setDashTab('alerts')}>View all →</button></div>
                {myNotices.slice(0, 3).map(n => <div key={n.id} className="minirow">
                  <span>{n.icon} <b>{n.title}</b><small>{n.body}</small></span><small className="muted">{n.date}</small></div>)}
                {myNotices.length === 0 && <p className="muted">No notifications yet.</p>}</section>
            </>}

            {dashTab === 'bookings' && <section className="panel">
              <div className="panelhead"><h3>🎟️ Upcoming bookings</h3>
                <button className="link" onClick={() => setView('bookings')}>Past & cancelled →</button></div>
              {upcoming.map(b => <article key={b.id} className="listrow"><div className="grow">
                <strong>{b.spotName}</strong> <span className="badge blue">{b.code}</span>
                <p className="muted">Slot {b.slot}{slotDetail(b)} · {b.date} {b.startHour}:00 → ends {endLabel(b)} · {b.hours}h · {inr(b.amount)} via {b.paymentMethod || 'Wallet'}</p></div>
                <div className="rowactions"><button onClick={() => setPass(b)}>📱 Pass</button>
                <button className="primary" onClick={() => extend(b)}>⏰ Extend</button>
                <button className="danger" onClick={() => cancel(b)}>Cancel</button></div></article>)}
              {upcoming.length === 0 && <div className="emptystate"><p>No active bookings yet.</p>
                <button className="primary" onClick={() => setView('home')}>Find parking</button></div>}
            </section>}

            {dashTab === 'favourites' && <section className="panel">
              <div className="panelhead"><h3>❤️ Favourite locations</h3></div>
              {favSpots.map(x => <article key={x.id} className="listrow"><div className="grow">
                <strong>{x.image} {x.name}</strong>
                <p className="muted">{x.area} · {available(x)} free · Car {inr(dynamicPrice(x, new Date().getHours(), 'Car').perHour)}/hr now · ⭐ {x.rating}</p></div>
                <div className="rowactions"><button onClick={() => toggleFav(x.id, x.name)}>Remove</button>
                <button className="primary" onClick={() => openSpot(x)}>Book</button></div></article>)}
              {favSpots.length === 0 && <p className="muted">No favourites yet. Tap 🤍 on any location on the home page.</p>}
            </section>}

            {dashTab === 'alerts' && <section className="panel">
              <div className="panelhead"><h3>🔔 Notifications</h3>
                {notices.length > 0 && <button className="link"
                  onClick={() => setNotices(notices.map(n => ({ ...n, read: true })))}>Mark all read</button>}</div>
              {myNotices.map(n => <article key={n.id} className={n.read ? 'listrow' : 'listrow unreadrow'}>
                <span className="noticeicon">{n.icon}</span>
                <div className="grow"><strong>{n.title}</strong><p className="muted">{n.body}</p>
                <small className="muted">{n.date}</small></div>
                {!n.read && <button onClick={() => setNotices(notices.map(x => x.id === n.id ? { ...x, read: true } : x))}>Mark read</button>}
              </article>)}
              {myNotices.length === 0 && <p className="muted">No notifications yet.</p>}
            </section>}

            {dashTab === 'profile' && <section className="panel">
              <div className="panelhead"><h3>👤 Profile</h3><span className="badge blue">{currentUser.role}</span></div>
              <div className="profilegrid">
                <label>Name<input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} /></label>
                <label>Phone<input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} /></label>
                <label>Vehicle number<input value={profile.vehicle} onChange={e => setProfile({ ...profile, vehicle: e.target.value })} /></label>
                <label>Email<input value={currentUser.email} disabled /></label>
              </div>
              <button className="primary" onClick={() => { if (!profile.name.trim() || !validPhone(profile.phone) || !validPlate(profile.vehicle)) { setToast('❌ Enter name, valid 10-digit phone and vehicle plate'); return } setUsers(users.map(u => u.id === currentUser.id ? { ...u, ...profile, name: profile.name.trim(), vehicle: normalizePlate(profile.vehicle), vehicles: addSavedPlate(savedPlates, profile.vehicle) } : u)); setVehicle(normalizePlate(profile.vehicle)); setToast('✅ Profile updated') }}>Save profile</button>
              <h4>🎁 Refer & earn {REFERRAL_POINTS} points</h4>
              <div className="summary"><span>Your referral code<br /><small className="muted">Friend applies it at sign-up or in Profile — you both earn {REFERRAL_POINTS} pts</small></span>
                <strong>{referralCodeFor(currentUser)}</strong></div>
              <div className="topup">
                <button onClick={() => { navigator.clipboard?.writeText(referralCodeFor(currentUser)); setToast('📋 Referral code copied') }}>📋 Copy code</button>
                <a href={`https://wa.me/?text=${encodeURIComponent('Park with ParkEasy Hubli-Dharwad! Use my referral code ' + referralCodeFor(currentUser) + ' and we both earn ' + REFERRAL_POINTS + ' points: https://parkeasy-five.vercel.app')}`} target="_blank" rel="noreferrer"><button>💬 Share on WhatsApp</button></a>
              </div>
              {currentUser.referredBy ? <p className="pos">✅ Referral already applied on your account (+{REFERRAL_POINTS} pts earned).</p>
              : <div className="topup"><input value={referralInput} onChange={e => setReferralInput(e.target.value)} placeholder="Enter friend's referral code" aria-label="Referral code" />
                <button className="primary" onClick={applyMyReferral}>Apply code · earn {REFERRAL_POINTS} pts</button></div>}
              <h4>🚗 Saved vehicle plates</h4>
              <div className="vehicles">{savedPlates.map(pl => <span key={pl} className="chip">{pl}
                <button className="link" aria-label={`Remove ${pl}`} onClick={() => setUsers(users.map(u => u.id === currentUser.id ? { ...u, vehicles: savedPlates.filter(x => x !== pl) } : u))}> ✕</button></span>)}</div>
              <div className="topup"><input value={plateInput} onChange={e => setPlateInput(e.target.value)} placeholder="KA 25 MN 1234" aria-label="New vehicle plate" />
                <button onClick={() => { if (!validPlate(plateInput)) { setToast('❌ Enter valid plate like KA 25 MN 1234'); return }
                  if (addSavedPlate(savedPlates, plateInput).length === savedPlates.length) { setToast(savedPlates.length >= 5 ? '❌ Maximum 5 saved plates — remove one first' : '❌ Plate already saved'); return }
                  setUsers(users.map(u => u.id === currentUser.id ? { ...u, vehicles: addSavedPlate(savedPlates, plateInput) } : u))
                  setPlateInput(''); setToast('✅ Plate saved') }}>Add plate</button></div>
            </section>}
          </section>
        </div>
      })()}
    </main>}

    {view === 'payments' && currentUser && <main className="page wide"><h2>💳 Payments & invoices</h2>
      <p className="muted">Demo payments only — UPI / Card / Wallet with OTP confirmation. No real money moves.</p>
      {(isAdmin ? payments : payments.filter(p=>p.userId===currentUser.id)).length===0 && <p className="empty">No payments yet. Book parking or top up wallet.</p>}
      {(isAdmin ? payments : payments.filter(p=>p.userId===currentUser.id)).map(pay =>
        <article key={pay.id} className="rowcard"><div className="grow"><strong>{pay.label}</strong> <span className="badge blue">{pay.invoiceId}</span>
          <p className="muted">{pay.userName} · {pay.method} ({pay.detail}) · {pay.date}{pay.bookingCode ? ` · ${pay.bookingCode}` : ''}</p></div>
          <strong>{inr(pay.amount)}</strong>
          <span className={pay.status==='success'?'badge green':'badge red'}>{pay.status}</span>
          <button onClick={() => setInvoice(pay)}>🧾 Invoice</button>
          {pay.status==='success' && <button className="danger" onClick={() => refundPayment(pay)}>Refund</button>}
        </article>)}
      <h3>Transaction history</h3>
      {txns.filter(x=>isAdmin || x.userId===currentUser.id).map(x =>
        <div key={x.id} className="txn"><span>{x.label}<small>{x.date}{x.method?` · ${x.method}`:''}{x.status?` · ${x.status}`:''}</small></span>
          <strong className={x.amount>=0?'pos':'neg'}>{x.amount>=0?'+':'−'}{inr(Math.abs(x.amount))}</strong></div>)}
    </main>}


    {view === 'support' && currentUser && <main className="page wide supportpage">
      <section className="supporthero">
        <div>
          <div className="eyebrow">ParkEasy Help Centre</div>
          <h2>How can we help?</h2>
          <p>Answers for booking, payments, refunds, lost vehicles and EV charging — or create a ticket and track it here. Support is available 24×7 in-app.</p>
          <div className="supportactions">
            <button className="primary" onClick={() => setShowSupport(true)}>Open support chat</button>
            <a className="supportmail" href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a>
          </div>
        </div>
        <div className="supportcontact" aria-label="Contact information">
          <strong>Contact ParkEasy</strong>
          <p>Email<br/><a href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a></p>
          <p>Hours<br/><b>24×7 in-app support</b></p>
          <p>Service area<br/><b>Hubballi–Dharwad, Karnataka</b></p>
          <small>Demo support: tickets and chat are stored locally in your browser.</small>
        </div>
      </section>

      <section aria-labelledby="help-topics-title">
        <div className="sectionhead"><div><h3 id="help-topics-title">Help topics</h3>
          <p className="muted">Choose a topic to filter FAQs and pre-fill a ticket.</p></div></div>
        <div className="helptopics">
          {HELP_TOPICS.map(topic => <article key={topic.id} className={faqTopic === topic.id ? 'helpcard active' : 'helpcard'}>
            <span aria-hidden="true">{topic.icon}</span><h4>{topic.title}</h4><p>{topic.blurb}</p>
            <div className="topup">
              <button onClick={() => { setFaqTopic(topic.id); setTicketForm(f => ({ ...f, topic: topic.id })); setOpenFaq(0) }}>View FAQs</button>
              <button onClick={() => askSupport(topic.chat)}>Ask chat</button>
            </div>
          </article>)}
        </div>
      </section>

      <div className="supportgrid">
        <section className="panel faqpanel" aria-labelledby="faq-title">
          <div className="sectionhead"><div><h3 id="faq-title">Frequently asked questions</h3>
            <p className="muted">{searchFaqs(faqQuery, faqTopic).length} answers</p></div>
            {faqTopic !== 'all' && <button onClick={() => { setFaqTopic('all'); setOpenFaq(0) }}>Show all</button>}</div>
          <label className="faqsearch">Search help
            <input value={faqQuery} onChange={e => { setFaqQuery(e.target.value); setOpenFaq(0) }}
              placeholder="Search refund, EV, invoice, lost vehicle…" aria-label="Search frequently asked questions" /></label>
          <div className="faqlist">
            {searchFaqs(faqQuery, faqTopic).map((faq, i) => <div key={faq.q} className="faqitem">
              <button className="faqquestion" aria-expanded={openFaq === i}
                onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                <span>{faq.q}</span><b aria-hidden="true">{openFaq === i ? '−' : '+'}</b></button>
              {openFaq === i && <p>{faq.a}</p>}
            </div>)}
            {searchFaqs(faqQuery, faqTopic).length === 0 &&
              <p className="empty">No FAQ matches that search. Create a ticket or open support chat.</p>}
          </div>
        </section>

        <section className="panel ticketpanel" aria-labelledby="ticket-title">
          <h3 id="ticket-title">Create a support ticket</h3>
          <p className="muted">Signed in as {currentUser.name} · {currentUser.email}</p>
          <form className="ticketform" onSubmit={e => { e.preventDefault(); submitTicket() }}>
            <label>Topic<select value={ticketForm.topic}
              onChange={e => setTicketForm({ ...ticketForm, topic: e.target.value as SupportTopicId })}>
              {HELP_TOPICS.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
              <option value="other">Other</option></select></label>
            <label>Priority<select value={ticketForm.priority}
              onChange={e => setTicketForm({ ...ticketForm, priority: e.target.value as TicketPriority })}>
              <option value="low">Low</option><option value="normal">Normal</option>
              <option value="high">High</option><option value="urgent">Urgent — vehicle/entry issue</option>
            </select></label>
            <label>Subject<input value={ticketForm.subject} maxLength={120}
              onChange={e => setTicketForm({ ...ticketForm, subject: e.target.value })}
              placeholder="e.g. Refund not received" /></label>
            <label>Booking / invoice code (optional)<input value={ticketForm.bookingCode}
              onChange={e => setTicketForm({ ...ticketForm, bookingCode: e.target.value })}
              placeholder="e.g. PE-XXXXXX" /></label>
            <label>Message<textarea value={ticketForm.message} maxLength={2000} rows={6}
              onChange={e => setTicketForm({ ...ticketForm, message: e.target.value })}
              placeholder="Describe what happened, location, vehicle number and what you need…" /></label>
            <button type="submit" className="primary big">Submit ticket</button>
            <small className="muted">You will get a ticket code instantly. Ticket status appears below.</small>
          </form>
        </section>
      </div>

      <section className="panel" aria-labelledby="my-tickets-title">
        <div className="sectionhead"><div><h3 id="my-tickets-title">{isAdmin ? 'All support tickets' : 'My support tickets'}</h3>
          <p className="muted">{visibleTickets(tickets, currentUser).length} ticket(s) · newest first</p></div>
          <button onClick={() => setShowSupport(true)}>Support chat</button></div>
        {visibleTickets(tickets, currentUser).length === 0 &&
          <p className="empty">No tickets yet. Check the FAQs above or create your first ticket.</p>}
        <div className="ticketlist">
          {visibleTickets(tickets, currentUser).map(ticket => <article key={ticket.id} className="ticketcard">
            <div className="grow">
              <strong>{ticket.subject}</strong> <span className="badge blue">{ticket.code}</span>
              <span className={ticket.status === 'resolved' || ticket.status === 'closed' ? 'badge green' : ticket.priority === 'urgent' ? 'badge red' : 'badge gold'}>
                {TICKET_STATUSES.find(x => x.id === ticket.status)?.label}</span>
              <p className="muted">{HELP_TOPICS.find(t => t.id === ticket.topic)?.title || 'Other'} · {ticket.priority} priority
                {ticket.bookingCode ? ` · ${ticket.bookingCode}` : ''} · created {ticket.createdAt} · updated {ticket.updatedAt}
                {isAdmin ? ` · ${ticket.userName} (${ticket.userEmail})` : ''}</p>
              <p>{ticket.message}</p>
              {ticket.reply && <p className="ticketreply"><b>ParkEasy:</b> {ticket.reply}</p>}
            </div>
            {isAdmin
              ? <label className="ticketstatus">Status<select value={ticket.status}
                  onChange={e => setTicketStatus(ticket, e.target.value as TicketStatus)}>
                  {TICKET_STATUSES.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
              : ticket.status !== 'closed' && <button onClick={() => setTicketStatus(ticket, 'closed')}>Close ticket</button>}
          </article>)}
        </div>
      </section>
    </main>}

    {view === 'alerts' && <main className="page"><h2>🔔 Notifications</h2>
      {notices.length > 0 && <button onClick={() => setNotices(notices.map(n => ({ ...n, read: true })))}>Mark all read</button>}
      {myNotices.length === 0 && <p className="empty">No notifications yet.</p>}
      {myNotices.map(n => <article key={n.id} className={n.read ? 'rowcard' : 'rowcard unread'}>
        <span className="emoji">{n.icon}</span>
        <div className="grow"><strong>{n.title}</strong><p className="muted">{n.body}</p><small className="muted">{n.date}</small></div>
        {!n.read && <button onClick={() => setNotices(notices.map(x => x.id === n.id ? { ...x, read: true } : x))}>Mark read</button>}
      </article>)}
    </main>}


    {view === 'owner' && currentUser && isOwner && <main className="page dashpage">
      {(() => { const os = ownerStats(spots, bookings, passes, currentUser.id)
        const mine = spots.filter(s => s.ownerId === currentUser.id)
        const myBookings = bookings.filter(b => mine.some(s => s.id === b.spotId))
        return <>
      <div className="dashhead"><div><h2>🏠 Owner dashboard</h2>
        <p className="muted">Add your parking space, earn from bookings and monthly passes. ParkEasy fee 10%.</p></div></div>
      <div className="statgrid">
        <div className="statcard"><span>💰</span><strong>{inr(os.earnings)}</strong><small>Total earnings</small></div>
        <div className="statcard"><span>🏦</span><strong>{inr(os.payout)}</strong><small>Payout after 10% fee ({inr(os.platformFee)})</small></div>
        <div className="statcard"><span>🅿️</span><strong>{os.locations}</strong><small>Your locations · {os.freeSlots}/{os.slots} slots free</small></div>
        <div className="statcard"><span>🎟️</span><strong>{os.bookings + os.passes}</strong><small>{os.bookings} bookings · {os.passes} monthly passes</small></div>
      </div>
      <section className="panel"><h3>➕ Add your parking space</h3>
        <div className="form">
          <label>Name*<input value={ownerForm.name} placeholder="e.g. My Home Parking, Vidyanagar" onChange={e=>setOwnerForm({...ownerForm,name:e.target.value})} /></label>
          <label>Area<input value={ownerForm.area} placeholder="Vidyanagar / SDMCET / Gokul Road" onChange={e=>setOwnerForm({...ownerForm,area:e.target.value})} /></label>
          <label className="grow">Address*<input value={ownerForm.address} placeholder="Street, landmark, Hubballi/Dharwad" onChange={e=>setOwnerForm({...ownerForm,address:e.target.value})} /></label>
          <label>Zone<select value={ownerForm.zone} onChange={e=>setOwnerForm({...ownerForm,zone:e.target.value})}>
            {ZONES.map(z=><option key={z}>{z}</option>)}</select></label>
          <label>Vehicle type<select value={ownerForm.vehicle} onChange={e=>setOwnerForm({...ownerForm,vehicle:e.target.value as VehicleType})}>
            {VEHICLE_TYPES.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
          <label>Slots<input type="number" min={1} max={500} value={ownerForm.slots} onChange={e=>setOwnerForm({...ownerForm,slots:+e.target.value||1})} /></label>
          <label>Price ₹/hr<input type="number" min={5} max={500} value={ownerForm.price} onChange={e=>setOwnerForm({...ownerForm,price:+e.target.value||5})} /></label>
          <label>Monthly pass ₹<input type="number" min={0} step={50} value={ownerForm.monthlyPass} onChange={e=>setOwnerForm({...ownerForm,monthlyPass:+e.target.value||0})} /></label>
        </div>
        <button className="primary big" onClick={addOwnerSpace}>🏠 List my parking space — live instantly</button>
        <p className="muted">Demo listing stored locally. Earnings above update when users book your space or buy a monthly pass.</p>
      </section>
      <section className="panel"><h3>Your locations</h3>
        {mine.length === 0 && <p className="muted">No locations yet — add your first parking space above.</p>}
        {mine.map(s => <article key={s.id} className="listrow"><div className="grow">
          <strong>{s.image} {s.name}</strong><p className="muted">{s.address} · {available(s)}/{s.totalSlots} free · {s.zone}</p></div>
          <a href={directionsUrl(s)} target="_blank" rel="noreferrer">🧭 {tr(lang,'directions')}</a>
          <button className="primary" onClick={() => openSpot(s)}>View / book</button></article>)}
      </section>
      <section className="panel"><h3>Bookings at your spaces</h3>
        {myBookings.length === 0 && <p className="muted">No bookings yet.</p>}
        {myBookings.map(b => <div key={b.id} className="minirow"><span>🎟️ <b>{b.spotName}</b> · {b.code}
          <small>{b.userName || 'Guest'} · {b.vehicle} · {b.date} {b.startHour}:00 · slot {b.slot}</small></span>
          <strong>{inr(b.amount)}</strong></div>)}
      </section>
        </> })()}
    </main>}

    {view === 'admin' && isAdmin && <main className="page dashpage">
      <div className="dashhead"><div><h2>Admin dashboard</h2>
        <p className="muted">Locations, slots, bookings, users and payments — one section at a time.</p></div>
        <button onClick={() => setView('dashboard')}>👤 User view</button></div>
      <div className="admintabs" role="tablist" aria-label="Admin sections">{(['overview','locations','bookings','users','payments','settings'] as const).map(tab =>
        <button key={tab} role="tab" aria-selected={adminTab === tab}
          className={adminTab === tab ? 'admintab active' : 'admintab'}
          onClick={() => setAdminTab(tab)}>{({overview:'📊 Overview',locations:'🅿️ Locations & slots',bookings:'🎟️ Bookings',users:'👥 Users',payments:'💳 Payments',settings:'⚙️ Settings'} as const)[tab]}</button>)}</div>
      {adminTab === 'overview' && <>
      <div className="stats">
        <div><strong>{stats.totalSpots}</strong><small>Locations</small></div>
        <div><strong>{stats.occupied}/{stats.totalSlots}</strong><small>Slots occupied ({stats.occupancyPct}%)</small></div>
        <div><strong>{stats.bookings}</strong><small>Bookings (this device)</small></div>
        <div><strong>{inr(stats.earnings)}</strong><small>Earnings</small></div>
        <div><strong>{stats.cancelled}</strong><small>Cancellations</small></div>
        <div><strong>{stats.avgRating}★</strong><small>Avg rating · {stats.evSpots} EV locations</small></div>
      </div>
      <div className="charts">
        <section className="chartcard"><h3>Occupancy by location</h3>
          {spots.map(s => <div key={s.id} className="barrow"><span>{s.area}</span>
            <div className="bar"><div style={{ width: occupancy(s) + '%' }} /></div><b>{occupancy(s)}%</b></div>)}
          <p className="muted">Busiest: {stats.topSpot}</p>
          <h3>Slots by vehicle type</h3>
          {stats.byVehicle.map(r => <div key={r.vehicle} className="barrow"><span>{r.vehicle}</span>
            <div className="bar"><div style={{ width: (r.total ? r.booked/r.total*100 : 0) + '%' }} /></div><b>{r.free} free</b></div>)}
          </section>
        <section className="chartcard"><h3>Earnings by day</h3>
          {stats.byDay.length === 0 && <p className="muted">No bookings yet — chart appears after first booking.</p>}
          {stats.byDay.map(d => <div key={d.date} className="barrow"><span>{d.date.slice(5)}</span>
            <div className="bar gold"><div style={{ width: d.amount / maxDay * 100 + '%' }} /></div><b>{inr(d.amount)}</b></div>)}
          <h3>Demand by start hour</h3>
          <div className="hourchart">{stats.byHour.map((n, h) =>
            <div key={h} className="hourbar" title={`${h}:00 — ${n} booking(s)`}>
              <div style={{ height: Math.max(4, n / maxHour * 70) + 'px' }} /><small>{h}</small></div>)}</div>
        </section>
      </div>

      </>}

      {adminTab === 'locations' && <section className="panel adminpanel">
      <h3>➕ Add new location</h3>
      <div className="form">
        <label>Name*<input value={newLoc.name} placeholder="e.g. Vidyanagar Metro Parking" onChange={e=>setNewLoc({...newLoc,name:e.target.value})} /></label>
        <label>Area<input value={newLoc.area} placeholder="Vidyanagar" onChange={e=>setNewLoc({...newLoc,area:e.target.value})} /></label>
        <label>Address*<input value={newLoc.address} placeholder="Gokul Road, near KLE Hospital" onChange={e=>setNewLoc({...newLoc,address:e.target.value})} /></label>
        <label>Zone<select value={newLoc.zone} onChange={e=>setNewLoc({...newLoc,zone:e.target.value})}>
          {ZONES.map(z=><option key={z}>{z}</option>)}</select></label>
        <label>Type<select value={newLoc.type} onChange={e=>setNewLoc({...newLoc,type:e.target.value as Spot['type']})}>
          <option>Covered</option><option>Open</option><option>Basement</option></select></label>
        <label>Icon<select value={newLoc.image} onChange={e=>setNewLoc({...newLoc,image:e.target.value})}>
          {['🅿️','🏬','🏢','🌳','🚉','🏥','🎓','✈️'].map(i=><option key={i}>{i}</option>)}</select></label>
        <label>Distance km<input type="number" min={0} step={0.1} value={newLoc.distanceKm} onChange={e=>setNewLoc({...newLoc,distanceKm:+e.target.value||0})} /></label>
        <label>Monthly pass ₹<input type="number" min={0} step={100} value={newLoc.monthlyPass} onChange={e=>setNewLoc({...newLoc,monthlyPass:+e.target.value||0})} /></label>
        <label>Map X %<input type="range" min={5} max={95} value={newLoc.x} onChange={e=>setNewLoc({...newLoc,x:+e.target.value})} /></label>
        <label>Map Y %<input type="range" min={5} max={95} value={newLoc.y} onChange={e=>setNewLoc({...newLoc,y:+e.target.value})} /></label>
      </div>
      <div className="vehicles">{AMENITIES.concat(['Restroom','Covered']).filter((a,i,arr)=>arr.indexOf(a)===i).map(a =>
        <button key={a} className={newLoc.amenities.includes(a)?'chip active':'chip'}
          onClick={()=>setNewLoc({...newLoc,amenities:newLoc.amenities.includes(a)?newLoc.amenities.filter(x=>x!==a):[...newLoc.amenities,a]})}>{a}</button>)}</div>
      <h4>Slots & price per vehicle type (0 slots = not offered)</h4>
      <div className="vtable">
        <div className="vrow vhead"><span>Vehicle</span><span>Total slots</span><span>Price ₹/hr</span></div>
        {VEHICLE_TYPES.map(v => <div key={v} className="vrow">
          <span>{VEHICLES.find(x=>x.type===v)?.icon} {v}</span>
          <input type="number" min={0} max={1000} value={newCfg[v].total} aria-label={`${v} slots`}
            onChange={e=>setNewCfg({...newCfg,[v]:{...newCfg[v],total:Math.max(0,+e.target.value||0)}})} />
          <input type="number" min={5} max={500} value={newCfg[v].pricePerHour} aria-label={`${v} price`}
            onChange={e=>setNewCfg({...newCfg,[v]:{...newCfg[v],pricePerHour:Math.max(5,+e.target.value||5)}})} />
        </div>)}
      </div>
      <h4>⏰ Timing price increase (peak hours)</h4>
      <div className="form">
        <label className="check"><input type="checkbox" checked={newPeak.enabled} onChange={e=>setNewPeak({...newPeak,enabled:e.target.checked})} /> Peak pricing on</label>
        <label>Morning peak<select value={newPeak.morningStart} onChange={e=>setNewPeak({...newPeak,morningStart:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>to<select value={newPeak.morningEnd} onChange={e=>setNewPeak({...newPeak,morningEnd:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>Evening peak<select value={newPeak.eveningStart} onChange={e=>setNewPeak({...newPeak,eveningStart:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>to<select value={newPeak.eveningEnd} onChange={e=>setNewPeak({...newPeak,eveningEnd:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>Peak increase %<input type="number" min={0} max={200} step={5} value={Math.round((newPeak.multiplier-1)*100)}
          onChange={e=>setNewPeak({...newPeak,multiplier:1+Math.max(0,+e.target.value||0)/100})} /></label>
      </div>
      <button className="primary big" onClick={addLocation}>➕ Add location ({VEHICLE_TYPES.reduce((a,v)=>a+newCfg[v].total,0)} slots) — live for users instantly</button>

      <h3>Edit location — slots, prices & peak timing</h3>
      <div className="form">
        <label>Location<select value={adminSpot} onChange={e => setAdminSpot(e.target.value)}>
          {spots.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label>Columns<select value={slotCols} onChange={e => setSlotCols(+e.target.value)}>
          {[6, 8, 10, 12, 15].map(n => <option key={n} value={n}>{n} per row</option>)}</select></label>
      </div>
      <div className="vtable">
        <div className="vrow vhead wide"><span>Vehicle</span><span>Total</span><span>Booked</span><span>Blocked</span><span>Free</span><span>Base ₹/hr</span><span>Now ₹/hr</span></div>
        {VEHICLE_TYPES.map(v => { const c = vehicleSlots(admin, v); const d = dynamicPrice(admin, new Date().getHours(), v)
          return <div key={v} className="vrow wide">
            <span>{VEHICLES.find(x=>x.type===v)?.icon} {v}</span>
            <input type="number" min={0} max={1000} value={c.total} aria-label={`${v} total slots`} onChange={e=>patchAdminVehicle(v,{total:+e.target.value||0})} />
            <input type="number" min={0} max={c.total} value={c.booked} aria-label={`${v} booked`} onChange={e=>patchAdminVehicle(v,{booked:+e.target.value||0})} />
            <input type="number" min={0} max={c.total-c.booked} value={c.blocked} aria-label={`${v} blocked`} onChange={e=>patchAdminVehicle(v,{blocked:+e.target.value||0})} />
            <b>{vehicleAvailable(admin, v)}</b>
            <input type="number" min={5} max={500} value={c.pricePerHour} aria-label={`${v} price`} onChange={e=>patchAdminVehicle(v,{pricePerHour:+e.target.value||5})} />
            <b>{inr(d.perHour)}{d.peak?' 🔥':''}</b>
          </div> })}
      </div>

      <h4>Edit location details</h4>
      <div className="form">
        <label>Name<input value={locForm.name} onChange={e=>setLocForm({...locForm,name:e.target.value})} /></label>
        <label>Area<input value={locForm.area} onChange={e=>setLocForm({...locForm,area:e.target.value})} /></label>
        <label className="grow">Address<input value={locForm.address} onChange={e=>setLocForm({...locForm,address:e.target.value})} /></label>
        <label>Zone<select value={locForm.zone} onChange={e=>setLocForm({...locForm,zone:e.target.value})}>
          {ZONES.map(z=><option key={z}>{z}</option>)}</select></label>
        <label>Type<select value={locForm.type} onChange={e=>setLocForm({...locForm,type:e.target.value as Spot['type']})}>
          <option>Covered</option><option>Open</option><option>Basement</option></select></label>
        <label>Icon<input value={locForm.image} onChange={e=>setLocForm({...locForm,image:e.target.value})} /></label>
        <label>Distance km<input type="number" min={0} step={0.1} value={locForm.distanceKm} onChange={e=>setLocForm({...locForm,distanceKm:+e.target.value||0})} /></label>
        <label>Monthly pass ₹<input type="number" min={0} step={100} value={locForm.monthlyPass} onChange={e=>setLocForm({...locForm,monthlyPass:+e.target.value||0})} /></label>
        <label className="grow">Amenities (comma separated)<input value={locForm.amenities} onChange={e=>setLocForm({...locForm,amenities:e.target.value})} /></label>
      </div>
      <div className="topup"><button className="primary" onClick={saveLocationEdit}>💾 Save location</button>
        <button className="danger" onClick={deleteLocation}>🗑️ Delete this location</button></div>
      <h4>⏰ Peak timing for {admin.name} <span className="muted">(same surge users see)</span></h4>
      <div className="form">
        <label className="check"><input type="checkbox" checked={admin.peak.enabled} onChange={e=>patchAdminPeak({enabled:e.target.checked})} /> Peak pricing on</label>
        <label>Morning<select value={admin.peak.morningStart} onChange={e=>patchAdminPeak({morningStart:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>to<select value={admin.peak.morningEnd} onChange={e=>patchAdminPeak({morningEnd:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>Evening<select value={admin.peak.eveningStart} onChange={e=>patchAdminPeak({eveningStart:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>to<select value={admin.peak.eveningEnd} onChange={e=>patchAdminPeak({eveningEnd:+e.target.value})}>{Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
        <label>Increase %<input type="number" min={0} max={200} step={5} value={Math.round((admin.peak.multiplier-1)*100)}
          onChange={e=>patchAdminPeak({multiplier:1+Math.max(0,+e.target.value||0)/100})} /></label>
      </div>
      <p className="muted">{peakLabel(admin)} · e.g. Car {inr(vehicleBasePrice(admin,'Car'))}/hr base → {inr(dynamicPrice(admin, admin.peak.morningStart, 'Car').perHour)}/hr at peak start, {inr(dynamicPrice(admin, 14, 'Car').perHour)}/hr off-peak.</p>

      <h4>Slot layout — {adminVehicle}</h4>
      <div className="vehicles">{VEHICLE_TYPES.map(v =>
        <button key={v} className={adminVehicle===v?'chip active':'chip'} onClick={()=>setAdminVehicle(v)}>
          {VEHICLES.find(x=>x.type===v)?.icon} {v} ({vehicleAvailable(admin,v)} free)</button>)}</div>
      {(() => { const c = vehicleSlots(admin, adminVehicle)
        const layout = slotLayout(admin, adminVehicle, bookings)
        const shown = Math.min(120, layout.length)
        return <>
      <p className="muted">🟩 free · 🟥 occupied · ⬛ blocked. Click a slot to edit/block/delete it, or click an empty ＋ cell to create a new slot there. Showing {shown} of {c.total} {adminVehicle} slots — hover a slot for its attributes; slots chosen by users show their booking code.</p>
      <div className="slotgrid" style={{ gridTemplateColumns: `repeat(${slotCols}, 1fr)` }}>
        {layout.slice(0, shown).map(slot =>
          <button key={slot.id} className={slot.status === 'occupied' ? 'slotcell taken' : slot.status === 'blocked' ? 'slotcell blocked' : 'slotcell'}
            title={`${slot.label} · ${slot.status}${slot.bookedByCode ? ` · selected by booking ${slot.bookedByCode}` : ''} · ${slot.attributes.join(' · ')} · ${slot.premiumPerHour > 0 ? '+' : ''}${inr(slot.premiumPerHour)}/hr`}
            onClick={() => openEditSlot(slot)}>
            {slot.label}{slot.bookedByCode ? ` · ${slot.bookedByCode}` : ''}</button>)}

        {Array.from({ length: 12 }).map((_, k) =>
          <button key={'empty'+k} className="slotcell emptycell" title={`Empty space — click to create a ${adminVehicle} slot here`}
            onClick={() => openNewSlot(k)}>＋<br /><small>empty</small></button>)}
      </div></> })()}

      {slotEditor && <div className="chartcard" style={{margin:'16px 0'}}>
        <h4>{slotEditor.isNew ? `➕ Create slot in empty space (${admin.name})` : `✏️ Edit slot ${slotEditor.label}`}</h4>
        <div className="form">
          <label>Vehicle type<select value={slotEditor.vehicle} disabled={!slotEditor.isNew}
            onChange={e=>setSlotEditor({...slotEditor,vehicle:e.target.value as VehicleType})}>
            {VEHICLE_TYPES.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
          <label>Slot label (blank = auto)<input value={slotEditor.label} placeholder="e.g. CC-G-001"
            onChange={e=>setSlotEditor({...slotEditor,label:e.target.value})} /></label>
          <label>Slot premium ₹/hr (− = discount)<input type="number" min={-20} max={100} value={slotEditor.premiumPerHour}
            onChange={e=>setSlotEditor({...slotEditor,premiumPerHour:+e.target.value||0})} /></label>
          <label>Status<select value={slotEditor.status}
            onChange={e=>setSlotEditor({...slotEditor,status:e.target.value as 'free'|'blocked'|'occupied'})}>
            <option value="free">🟩 Free</option><option value="blocked">⬛ Blocked (maintenance)</option>
            <option value="occupied">🟥 Occupied</option></select></label>
        </div>
        <div className="vehicles">
          {([['nearEntry','🚪 Near entry'],['evCharger','⚡ EV charger'],['covered','☂️ Covered'],
             ['cctv','📹 CCTV'],['wide','↔️ Wide slot']] as const).map(([key,label]) =>
            <label key={key} className="check"><input type="checkbox" checked={slotEditor[key]}
              onChange={e=>setSlotEditor({...slotEditor,[key]:e.target.checked})} /> {label}</label>)}
        </div>
        <div className="topup">
          <button className="primary" onClick={saveSlotEditor}>{slotEditor.isNew ? '➕ Create slot' : '💾 Save slot'}</button>
          {!slotEditor.isNew && <button className="danger" onClick={deleteSlot}>🗑️ Delete slot</button>}
          <button onClick={()=>setSlotEditor(null)}>Cancel</button>
        </div>
        <p className="muted">Base price for {slotEditor.vehicle} is {inr(vehicleBasePrice(admin, slotEditor.vehicle))}/hr — slot premium is added on top for users who choose this slot.</p>
      </div>}
      <h3>All locations</h3>
      {spots.map(s => <article key={s.id} className="rowcard">
        <div className="grow"><strong>{s.image} {s.name}</strong>
          <p className="muted">{s.area} · {available(s)} free / {s.totalSlots} · {peakLabel(s)} · monthly {inr(s.monthlyPass)}</p>
          <div>{s.vehicles.map(v => <span key={v} className="vchip">{VEHICLES.find(x=>x.type===v)?.icon} {v} {vehicleAvailable(s,v)}/{vehicleSlots(s,v).total} · {inr(dynamicPrice(s, new Date().getHours(), v).perHour)}/hr</span>)}</div></div>
        <button onClick={() => { setAdminSpot(s.id); setAdminTab('locations') }}>Edit slots/prices</button>
      </article>)}

      </section>}

      {adminTab === 'bookings' && <section className="panel adminpanel"><h3>All bookings ({bookings.length})</h3>
        {bookings.length===0 && <p className="empty">No bookings yet.</p>}
        {bookings.map(b => <article key={b.id} className="rowcard"><div className="grow"><strong>{b.spotName}</strong> <span className="badge blue">{b.code}</span>
          <p className="muted">{b.userName || 'Guest'} · {b.vehicle} ({b.vehicleType}) · selected slot <b>{b.slot}</b>{slotDetail(b)} · {b.date} {b.startHour}:00 · {inr(b.amount)} via {b.paymentMethod || 'Wallet'}</p></div>
          <span className={b.status==='confirmed'?'badge green':'badge red'}>{b.status}</span>
          {b.status==='confirmed' && <><button onClick={()=>setBookings(bookings.map(x=>x.id===b.id?{...x,status:'completed'}:x))}>✅ Complete</button><button className="danger" onClick={()=>cancel(b)}>Cancel</button></>}</article>)}</section>}
      {adminTab === 'users' && <section className="panel adminpanel"><h3>Users ({users.length})</h3>
        {users.map(u => <article key={u.id} className="rowcard"><div className="grow"><strong>{u.role==='admin'?'🛠️':'👤'} {u.name}</strong>
          <p className="muted">{u.email} · {u.phone} · {u.vehicle} · wallet {inr(u.wallet)} · {u.points} pts · joined {u.createdAt}</p></div>
          <span className={u.active?'badge green':'badge red'}>{u.active?'active':'disabled'}</span>
          <button onClick={()=>setUsers(users.map(x=>x.id===u.id?{...x,wallet:x.wallet+100}:x))}>+₹100 wallet</button><button onClick={()=>setUsers(users.map(x=>x.id===u.id?{...x,wallet:Math.max(0,x.wallet-100)}:x))}>−₹100</button><button disabled={u.id===currentUser?.id} onClick={()=>setUsers(users.map(x=>x.id===u.id?{...x,role:x.role==='admin'?'user':'admin'}:x))}>Make {u.role==='admin'?'user':'admin'}</button>
          <button className="danger" disabled={u.id===currentUser?.id} onClick={()=>setUsers(users.map(x=>x.id===u.id?{...x,active:!x.active}:x))}>{u.active?'Disable':'Enable'}</button>
        </article>)}</section>}
      {adminTab === 'payments' && <section className="panel adminpanel"><h3>All payments ({payments.length}) · collected {inr(payments.filter(p=>p.status==='success').reduce((a,p)=>a+p.amount,0))}</h3>
        {payments.length===0 && <p className="empty">No payments yet.</p>}
        {payments.map(pay => <article key={pay.id} className="rowcard"><div className="grow"><strong>{pay.label}</strong> <span className="badge blue">{pay.invoiceId}</span>
          <p className="muted">{pay.userName} · {pay.method} ({pay.detail}) · {pay.date}</p></div>
          <strong>{inr(pay.amount)}</strong><span className={pay.status==='success'?'badge green':'badge red'}>{pay.status}</span>
          <button onClick={()=>setInvoice(pay)}>🧾 Invoice</button>
          {pay.status==='success' && <button className="danger" onClick={()=>refundPayment(pay)}>Refund</button>}</article>)}</section>}
      
      {adminTab === 'settings' && <section className="panel adminpanel"><h3>⚙️ Site settings</h3>
        <div className="form" style={{display:'grid',maxWidth:640}}>
          <label>Announcement banner (blank = hidden)<input value={settings.announcement}
            onChange={e=>setSettings({...settings,announcement:e.target.value})} placeholder="e.g. 🎉 20% off monthly passes this week" /></label>
          <label className="check"><input type="checkbox" checked={settings.maintenance}
            onChange={e=>setSettings({...settings,maintenance:e.target.checked})} /> Maintenance mode — block new bookings</label>
          <label>Maintenance message<input value={settings.maintenanceMessage}
            onChange={e=>setSettings({...settings,maintenanceMessage:e.target.value})} /></label>
          <label>Support email<input value={settings.supportEmail}
            onChange={e=>setSettings({...settings,supportEmail:e.target.value})} /></label>
        </div>
        <p className="muted">Settings save automatically in this browser and apply instantly for users.</p></section>}
      {adminTab === 'settings' && <button className="danger" onClick={resetDemo}>Reset demo data</button>}
    </main>}

    {pass && <div className="overlay" onClick={() => setPass(null)}>
      <div className="modal passmodal" role="dialog" aria-modal="true" aria-label="Entry pass" onClick={e => e.stopPropagation()}>
        <button className="close" aria-label="Close dialog" onClick={() => setPass(null)}>✕</button>
        <h2>📱 Entry pass</h2>
        <div className="qr" aria-label={`Entry code ${pass.code}`}>
          {qrPattern(pass.code).map((on, i) => <span key={i} className={on ? 'on' : ''} />)}
        </div>
        <p className="passcode">{pass.code}</p>
        <div className="summary"><span>{pass.spotName}</span><strong>Slot {pass.slot}</strong></div>
        {pass.slotAttributes?.length ? <p className="muted">🎯 {slotPriorityLabel(pass.slotPriority)} · {pass.slotAttributes.join(' · ')}{pass.slotPremiumPerHour ? ` · ${pass.slotPremiumPerHour > 0 ? '+' : '−'}${inr(Math.abs(pass.slotPremiumPerHour))}/hr` : ''}</p> : null}
        <p className="muted">{pass.vehicle} ({pass.vehicleType}) · {pass.date} · {pass.startHour}:00 for {pass.hours}h · paid {inr(pass.amount)}</p>
        {addOnLabel(pass.addOns) && <p>✨ {addOnLabel(pass.addOns)}</p>}
        {pass.recurrence && pass.recurrence !== 'once' && <p className="muted">📆 {pass.recurrence} recurring series</p>}
        <p className="muted">Show this pass at entry. Demo pass generated locally from your booking code.</p>
        {pass.status === 'confirmed' && <button className="primary big" onClick={() => { const b = pass; setPass(null); extend(b) }}>⏰ Extend parking time</button>}
        <button className="big" onClick={() => { setPass(null); setView('bookings') }}>View my bookings</button>
      </div>
    </div>}

    {selected && quote && <div className="overlay" onClick={() => setSelected(null)}>
      <div className="modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <button className="close" aria-label="Close dialog" onClick={() => setSelected(null)}>✕</button>
        <h2>{selected.image} {selected.name}
          <button className="fav" onClick={() => toggleFav(selected.id, selected.name)}>{favourites.includes(selected.id) ? '❤️' : '🤍'}</button></h2>
        <div className="spotphoto modalphoto" style={{ background: spotGradient(selected) }} role="img" aria-label={`${selected.name} photo placeholder`}>
          <span>{selected.image}</span><small>{selected.area} · {selected.city}</small></div>
        <p className="muted">📍 {selected.address} · ⭐ {selected.rating} ({selected.reviews}) · {available(selected)} slots free ({vehicleAvailable(selected, vehicleType)} {vehicleType}) · monthly pass {inr(selected.monthlyPass)}</p>
        <p><a href={directionsUrl(selected)} target="_blank" rel="noreferrer">🧭 {tr(lang,'directions')} to {selected.name} (Google Maps)</a></p>
        <div className="vehicles">
          <button className={bookingMode==='hourly'?'chip active':'chip'} onClick={()=>setBookingMode('hourly')}>⏱️ Hourly booking</button>
          <button className={bookingMode==='monthly'?'chip active':'chip'} onClick={()=>setBookingMode('monthly')}>🎫 {tr(lang,'monthlyPass')} · {inr(monthlyPassQuote(selected, vehicleType).amount)}</button>
        </div>
        <div className="amen">{selected.amenities.map(a => <span key={a}>{a}</span>)}</div>
        <p className="muted">Select vehicle type — separate slots & price for each:</p>
        <div className="vehicles">
          {VEHICLES.map(v => { const c = vehicleSlots(selected, v.type); const free = vehicleAvailable(selected, v.type)
            const d = dynamicPrice(selected, startHour, v.type)
            return <button key={v.type} disabled={c.total <= 0 || free <= 0}
              className={vehicleType === v.type ? 'chip active' : 'chip'} onClick={() => { setVehicleType(v.type); setSelectedSlotId('') }}>
              {v.icon} {v.type}<br /><small>{c.total <= 0 ? 'no slots' : free <= 0 ? 'FULL' : `${free}/${c.total} free`} · {inr(d.perHour)}/hr{d.peak ? ' 🔥 peak' : ''}</small></button> })}
        </div>
        <p className="muted">{peakLabel(selected)} — timing surge is included in the price below before you pay.</p>
        <div className="form">
          <label>Vehicle number<input value={vehicle} onChange={e => setVehicle(e.target.value)} placeholder="KA 25 MN 1234" /></label>
          {savedPlates.length > 0 && <label>Saved plates<select value={savedPlates.includes(vehicle) ? vehicle : ''} onChange={e => e.target.value && setVehicle(e.target.value)}>
            <option value="">Choose saved plate…</option>{savedPlates.map(pl => <option key={pl} value={pl}>{pl}</option>)}</select></label>}
          <label>Date<input type="date" min={today()} value={date} onChange={e => setDate(e.target.value)} /></label>
          <label>Start hour<select value={startHour} onChange={e => setStartHour(+e.target.value)}>
            {Array.from({ length: 24 }).map((_, h) => <option key={h} value={h}>{h}:00{isPeakHour(selected, h) ? ` 🔥 peak ×${selected.peak.multiplier}` : ''} · {inr(dynamicPrice(selected, h, vehicleType).perHour)}/hr</option>)}</select></label>
          <label>Duration<select value={hours} onChange={e => setHours(+e.target.value)}>
            {[1, 2, 3, 4, 6, 8, 12, 24].map(h => <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''}{h >= 8 ? ' (−15%)' : h >= 4 ? ' (−8%)' : ''}</option>)}</select></label>
          <label className="check"><input type="checkbox" checked={redeem} disabled={points < 100}
            onChange={e => setRedeem(e.target.checked)} /> Redeem points ({points} pts = {inr(Math.floor(points / 100) * 10)})</label>
        </div>

        {bookingMode === 'hourly' && <>
        <h3>📆 Pre-book / recurring</h3>
        <div className="vehicles">
          <button className="chip" onClick={() => setDate(tomorrow())}>🌅 Tomorrow ({tomorrow()})</button>
          {RECURRENCES.map(r => <button key={r.id} title={r.hint}
            className={recurrence === r.id ? 'chip active' : 'chip'} onClick={() => setRecurrence(r.id)}>
            {r.icon} {r.label}<br /><small>{r.hint}</small></button>)}
          {recurrence !== 'once' && <label>Days<select value={occurrences} onChange={e => setOccurrences(+e.target.value)}>
            {[3,5,7,10,14,20,30].map(n => <option key={n} value={n}>{n} bookings</option>)}</select></label>}
        </div>
        {seriesDates.length > 1 && <p className="muted">📆 {seriesDates.length} bookings: {seriesDates[0]} → {seriesDates[seriesDates.length-1]}
          {recurrence === 'weekdays' ? ' (weekends skipped)' : ''} · same slot {chosenSlot?.label || ''} & time {startHour}:00 · pay once {inr(seriesTotal)}</p>}
        <h3>✨ Add-ons</h3>
        <div className="vehicles">
          <label className="check chip"><input type="checkbox" checked={valet} onChange={e => setValet(e.target.checked)} /> 🧑‍✈️ Valet parking · {inr(ADD_ON_PRICES.valet)}</label>
          <label className="check chip"><input type="checkbox" checked={carWash} onChange={e => setCarWash(e.target.checked)} /> 🧼 Car wash · {inr(ADD_ON_PRICES.carWash)}</label>
        </div>
        <div className="vehicles"><span>⚡ EV charging:</span>
          {EV_KWH_OPTIONS.map(k => <button key={k} className={evKwh === k ? 'chip active' : 'chip'} onClick={() => setEvKwh(k)}>
            {k === 0 ? 'No charging' : `${k} kWh · ${inr(evChargingQuote(selected, k).amount)}`}</button>)}
        </div>
        {evKwh > 0 && <p className="muted">⚡ {evKwh} kWh × {inr(evChargingQuote(selected, evKwh).pricePerKwh)}/kWh
          = {inr(evChargingQuote(selected, evKwh).amount)} · ~{evChargingQuote(selected, evKwh).chargeMinutes} min on 7 kW AC charger
          {selected.amenities.includes('EV charging') ? ' · EV charging available here' : ' · arranged via partner charger'}</p>}
        {comparison && comparison.rows.length > 1 && <div className="quote">
          <div><span>💸 Price comparison · {vehicleType} at {startHour}:00</span><b>{comparison.isCheapest ? '🏆 This is cheapest' : `save ${inr(comparison.savingPerHour)}/hr`}</b></div>
          {comparison.rows.slice(0, 4).map(r => <div key={r.spot.id} className="muted">
            <span>{r.spot.id === selected.id ? '👉 ' : ''}{r.spot.name} · {r.free} free · {r.distanceKm} km</span>
            <span>{inr(r.perHour)}/hr {r.spot.id !== selected.id && <button className="link" onClick={() => openSpot(r.spot)}>switch</button>}</span></div>)}
          {comparison.alert && !comparison.isCheapest && <p className="pos">{comparison.alert}</p>}
        </div>}
        </>}
        {(() => { const at = availabilityAt(selected, vehicleType, bookings, date, startHour, hours)
          const mq = monthlyPassQuote(selected, vehicleType)
          return bookingMode === 'monthly'
            ? <div className="quote"><div><span>🎫 {tr(lang,'monthlyPass')} · {vehicleType} · {selected.name}</span><b>{inr(mq.amount)}</b></div>
              <div className="muted"><span>Valid {date} → {passValidUntil(date)} (30 days) · {inr(mq.perDay)}/day</span>
              <span>vs hourly {inr(mq.hourlyEquivalent)} · save {inr(mq.savings)}</span></div>
              <div className="total"><span>Unlimited entry for {normalizePlate(vehicle) || 'your vehicle'}</span><strong>{inr(mq.amount)}</strong></div></div>
            : <p className={at.available ? 'pos' : 'neg'}>📅 Availability {date} {startHour}:00 for {hours}h: {at.free}/{at.total} {vehicleType} slots free ({at.occupied} occupied, {at.blocked} blocked)</p> })()}
        {bookingMode === 'hourly' && <div className="slotpicker">
          <h3>🎯 Choose your slot — {vehicleType}</h3>
          <p className="muted">Pick by your priority, or tap any free slot. ⭐ = recommended for your priority · 🟩 free · 🟥 occupied · ⬛ blocked.</p>
          <div className="vehicles">
            {SLOT_PRIORITIES.map(pr => {
              const rec = recommendSlot(slotOptions, pr.id)
              return <button key={pr.id} title={pr.hint} disabled={!rec}
                className={slotPriority === pr.id ? 'chip active' : 'chip'} onClick={() => choosePriority(pr.id)}>
                {pr.icon} {pr.label}<br /><small>{rec ? `${rec.label} · ${rec.premiumPerHour > 0 ? '+' : ''}${inr(rec.premiumPerHour)}/hr` : 'none free'}</small></button> })}
          </div>
          {chosenSlot ? <div className="summary slotchoice">
            <span>Your slot <strong>{chosenSlot.label}</strong>{recommendedSlot?.id === chosenSlot.id ? ' ⭐ recommended' : ''}
              <br /><small>{chosenSlot.attributes.join(' · ')}</small></span>
            <strong>{chosenSlot.premiumPerHour === 0 ? 'Included' : `${chosenSlot.premiumPerHour > 0 ? '+' : '−'}${inr(Math.abs(chosenSlot.premiumPerHour))}/hr`}</strong>
          </div> : <p className="empty">❌ No free slot matches “{slotPriorityLabel(slotPriority)}” for {vehicleType}. Choose another priority above.</p>}
          <div className="slotlegend muted"><span>🚪 entry</span><span>⚡ EV charger</span><span>☂️ covered</span><span>📹 CCTV</span><span>🏁 ground</span><span>↔️ wide</span></div>
          <div className="slotgrid pickgrid">
            {slotOptions.map(slot => {
              const match = slotMatchesPriority(slot, slotPriority)
              const icons = `${slot.nearEntry ? '🚪' : ''}${slot.evCharger ? '⚡' : ''}${slot.covered ? '☂️' : ''}${slot.cctv ? '📹' : ''}${slot.groundFloor ? '🏁' : ''}${slot.wide ? '↔️' : ''}`
              return <button key={slot.id} disabled={slot.status !== 'free'}
                className={`slotcell pick ${slot.status}${chosenSlot?.id === slot.id ? ' chosen' : ''}${recommendedSlot?.id === slot.id ? ' recommended' : ''}${slot.status === 'free' && !match ? ' dim' : ''}`}
                title={`${slot.label} · ${slot.status}${slot.bookedByCode ? ` (${slot.bookedByCode})` : ''} · ${slot.attributes.join(' · ')} · ${slot.premiumPerHour > 0 ? '+' : ''}${inr(slot.premiumPerHour)}/hr`}
                onClick={() => setSelectedSlotId(slot.id)}>
                <b>{recommendedSlot?.id === slot.id ? '⭐ ' : ''}{slot.label}</b>
                <small>{slot.status === 'free' ? `${icons || '🅿️'} ${slot.premiumPerHour > 0 ? '+' : ''}${inr(slot.premiumPerHour)}/hr` : slot.status}</small>
              </button> })}
          </div>
          <p className="muted">{slotOptions.filter(x => x.status === 'free').length} free · {slotOptions.filter(x => x.status === 'occupied').length} occupied · {slotOptions.filter(x => x.status === 'blocked').length} blocked of {slotOptions.length} {vehicleType} slots. Premium/discount is included in the quote below.</p>
        </div>}
        {bookingMode === 'hourly' && <div className="quote">
          <div><span>{inr(quote.perHour)}/hr × {hours}h ({vehicleType})</span><b>{inr(quote.baseAmount)}</b></div>
          <div className="muted"><span>{quote.reason} · ×{quote.multiplier} timing/demand</span><span>{vehicleType} base {inr(quote.basePerHour)}/hr · {vehicleAvailable(selected, vehicleType)} {vehicleType} slots free</span></div>
          {chosenSlot && <div className="muted"><span>Slot {chosenSlot.label} ({slotPriorityLabel(slotPriority)}) · {chosenSlot.attributes.join(' · ')}</span><span>{chosenSlot.premiumPerHour === 0 ? 'no extra charge' : `${chosenSlot.premiumPerHour > 0 ? '+' : '−'}${inr(Math.abs(chosenSlot.premiumPerHour))}/hr included`}</span></div>}
          {addOns && addOns.valetAmount > 0 && <div><span>🧑‍✈️ Valet parking</span><b>{inr(addOns.valetAmount)}</b></div>}
          {addOns && addOns.carWashAmount > 0 && <div><span>🧼 Car wash</span><b>{inr(addOns.carWashAmount)}</b></div>}
          {addOns && addOns.evAmount > 0 && <div><span>⚡ EV charging {addOns.evKwh} kWh × {inr(addOns.evPricePerKwh)}/kWh</span><b>{inr(addOns.evAmount)}</b></div>}
          {seriesDates.length > 1 && <div className="muted"><span>{inr(perBookingTotal)} × {seriesDates.length} {recurrence} bookings</span><span>{seriesDates[0]} → {seriesDates[seriesDates.length-1]}</span></div>}
          {quote.longStay > 0 && <div className="pos"><span>Long-stay discount</span><b>−{inr(quote.longStay)}</b></div>}
          {quote.pointsDiscount > 0 && <div className="pos"><span>Points redeemed</span><b>−{inr(quote.pointsDiscount)}</b></div>}
          <div className="total"><span>Total · earn {Math.floor(seriesTotal/10)} pts · wallet {inr(wallet)}</span><strong>{inr(seriesTotal)}</strong></div>
        </div>}
        <button className="primary big" disabled={bookingMode === 'hourly' && !chosenSlot} onClick={book}>
          {bookingMode === 'monthly' ? `Buy monthly pass · ${inr(monthlyPassQuote(selected, vehicleType).amount)}`
            : chosenSlot ? `Proceed to payment · slot ${chosenSlot.label}${seriesDates.length > 1 ? ` ×${seriesDates.length}` : ''} · ${inr(seriesTotal)}` : 'Select a free slot to continue'}</button>
        <h3>Reviews</h3>
        <div className="breakdown">{ratingBreakdown(reviews, selected.id).map(r =>
          <div key={r.star} className="barrow"><span>{r.star}★</span>
            <div className="bar"><div style={{ width: (spotReviews.length ? r.count / spotReviews.length * 100 : 0) + '%' }} /></div><b>{r.count}</b></div>)}</div>
        {spotReviews.length === 0 && <p className="muted">No reviews yet — be the first.</p>}
        {spotReviews.map(r => <div key={r.id} className="review">
          <strong>{'⭐'.repeat(r.rating)} {r.author}</strong><p>{r.text}</p><small>{r.date}</small>
          <button className="link" disabled={helped.includes(r.id)} onClick={() => {
            setReviews(reviews.map(x => x.id === r.id ? { ...x, helpful: x.helpful + 1 } : x)); setHelped([...helped, r.id])
          }}>👍 Helpful ({r.helpful})</button></div>)}
        <div className="form">
          <label>Your rating<select value={reviewRating} onChange={e => setReviewRating(+e.target.value)}>
            {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ⭐</option>)}</select></label>
          <label className="grow">Review (+20 pts)<input placeholder="How was the parking?" value={reviewText} onChange={e => setReviewText(e.target.value)} /></label>
          <button onClick={addReview}>Post review</button>
        </div>
      </div>
    </div>}

    {showAuth && <div className="overlay" onClick={() => setShowAuth(false)}>
      <div className="modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
        <button className="close" aria-label="Close dialog" onClick={() => setShowAuth(false)}>✕</button>
        {authCard}
      </div></div>}

    {extendFor && (() => { const spot = spots.find(s => s.id === extendFor.spotId)
      const live = bookings.find(x => x.id === extendFor.id) || extendFor
      const q = spot ? extensionQuote(spot, live, extendHours, bookings) : null
      return <div className="overlay" onClick={() => setExtendFor(null)}>
      <div className="modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <button className="close" aria-label="Close dialog" onClick={() => setExtendFor(null)}>✕</button>
        <h2>⏰ Extend parking time</h2>
        <p className="muted">{live.spotName} · slot <b>{live.slot}</b> · {live.vehicle} ({live.vehicleType}) · {live.code}</p>
        <div className="summary"><span>Currently ends</span><strong>{endLabel(live)}</strong></div>
        <p>How much more time?</p>
        <div className="vehicles">
          {EXTEND_OPTIONS.map(h => { const oq = spot ? extensionQuote(spot, live, h, bookings) : null
            return <button key={h} disabled={!oq?.ok} className={extendHours === h ? 'chip active' : 'chip'}
              onClick={() => setExtendHours(h)}>+{h} hour{h > 1 ? 's' : ''}<br />
              <small>{oq?.ok ? `${inr(oq.amount)} · till ${oq.newEnd.toLocaleString('en-IN', { day:'numeric', month:'short', hour:'numeric', minute:'2-digit' })}` : 'unavailable'}</small></button> })}
        </div>
        {q && <div className="quote">
          {q.breakdown.map((x, i) => <div key={i}><span>{x.date} {x.hour}:00–{(x.hour + 1) % 24}:00 · {live.vehicleType}{x.peak ? ' 🔥 peak' : ''}</span><b>{inr(x.perHour)}</b></div>)}
          <div className="muted"><span>{q.reason}</span><span>earn {q.pointsEarned} pts</span></div>
          <div className="total"><span>New end: {q.newEnd.toLocaleString('en-IN', { day:'numeric', month:'short', hour:'numeric', minute:'2-digit' })} · total {q.newHours}h</span><strong>{inr(q.amount)}</strong></div>
        </div>}
        {q && !q.ok && <p className="empty">❌ {q.reason}</p>}
        <button className="primary big" disabled={!q?.ok} onClick={confirmExtend}>
          {q?.ok ? `Proceed to payment · ${inr(q.amount)} (Wallet / UPI / Card)` : 'Extension unavailable'}</button>
        <p className="muted">Same slot is kept — no need to move your vehicle. Price uses the current {live.vehicleType} rate for each added hour, including peak-timing surge.</p>
      </div></div> })()}

    {checkout && currentUser && <div className="overlay" onClick={() => setCheckout(null)}>
      <div className="modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
        <button className="close" aria-label="Close dialog" onClick={() => setCheckout(null)}>✕</button>
        <h2>💳 Checkout</h2>
        <div className="summary"><span>{checkout.label}</span><strong>{inr(checkout.amount)}</strong></div>
        {!otpStep ? <>
          <div className="vehicles">
            {((checkout.kind === 'topup' ? ['UPI','Card'] : ['UPI','Card','Wallet']) as PaymentMethod[]).map(m =>
              <button key={m} className={payMethod===m?'chip active':'chip'} onClick={()=>setPayMethod(m)}>
                {m==='UPI'?'📱 UPI':m==='Card'?'💳 Card':'👛 Wallet'} {m==='Wallet'?`(${inr(wallet)})`:''}</button>)}
          </div>
          <div className="form" style={{display:'grid'}}>
            {payMethod==='UPI' && <label>UPI ID<input value={payForm.upi} onChange={e=>setPayForm({...payForm,upi:e.target.value})} placeholder="name@okhdfc" /></label>}
            {payMethod==='Card' && <>
              <label>Name on card<input value={payForm.name} onChange={e=>setPayForm({...payForm,name:e.target.value})} /></label>
              <label>Card number<input value={payForm.card} onChange={e=>setPayForm({...payForm,card:e.target.value})} placeholder="4242 4242 4242 4242" /></label>
              <label>Expiry (MM/YY)<input value={payForm.expiry} onChange={e=>setPayForm({...payForm,expiry:e.target.value})} /></label>
              <label>CVV<input type="password" maxLength={3} value={payForm.cvv} onChange={e=>setPayForm({...payForm,cvv:e.target.value})} /></label></>}
            {payMethod==='Wallet' && <p className="muted">Pay instantly from ParkEasy wallet. Balance after: {inr(wallet-checkout.amount)}</p>}
          </div>
          <button className="primary big" onClick={startOtp}>{payMethod==='Wallet'?`Pay ${inr(checkout.amount)} from wallet`:`Send OTP & pay ${inr(checkout.amount)}`}</button>
          <p className="muted">🔒 Demo checkout — no real payment gateway, no real money.</p>
        </> : <>
          <p>📩 OTP sent to {payMethod==='UPI'?payForm.upi:currentUser.phone}. <b>Demo OTP: {otpCode}</b></p>
          <div className="form" style={{display:'grid'}}>
            <label>Enter 6-digit OTP<input inputMode="numeric" maxLength={6} value={otpInput} onChange={e=>setOtpInput(e.target.value.replace(/\D/g,''))} placeholder="••••••" /></label>
          </div>
          <button className="primary big" onClick={finalizePayment}>Verify OTP & pay {inr(checkout.amount)}</button>
          <button className="link" onClick={()=>setOtpStep(false)}>← Change payment method</button>
        </>}
      </div></div>}

    {invoice && <div className="overlay" onClick={() => setInvoice(null)}>
      <div className="modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
        <button className="close" aria-label="Close dialog" onClick={() => setInvoice(null)}>✕</button>
        <h2>🧾 Invoice {invoice.invoiceId}</h2>
        <pre className="invoice">{invoiceText(invoice, bookings.find(b=>b.code===invoice.bookingCode))}</pre>
        <div className="topup">
          <button className="primary" onClick={() => window.print()}>🖨️ Print / Save PDF</button>
          <button onClick={() => {
            const blob = new Blob([invoiceText(invoice, bookings.find(b=>b.code===invoice.bookingCode))], {type:'text/plain'})
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = invoice.invoiceId + '.txt'; a.click()
          }}>⬇️ Download invoice</button>
          {invoice.status==='success' && <button className="danger" onClick={()=>{refundPayment(invoice); setInvoice({...invoice,status:'refunded'})}}>Refund to wallet</button>}
        </div>
      </div></div>}

    <button className="supportfab" onClick={() => setShowSupport(true)} aria-label="Open support chat">💬 Support</button>
    {showSupport && <div className="overlay" onClick={() => setShowSupport(false)}>
      <div className="modal supportmodal" role="dialog" aria-modal="true" aria-label="Support chat" onClick={e => e.stopPropagation()}>
        <button className="close" aria-label="Close dialog" onClick={() => setShowSupport(false)}>✕</button>
        <h2>💬 ParkEasy support</h2>
        <p className="muted">Lost vehicle help, refunds, EV charging, add-ons, recurring bookings & more. Local demo bot — replies instantly.</p>
        <div className="vehicles">{SUPPORT_TOPICS.map(topic =>
          <button key={topic} className="chip" onClick={() => askSupport(topic)}>{topic}</button>)}</div>
        <div className="chatlog">
          {chat.filter(m => !m.userId || m.userId === currentUser?.id).length === 0 && <div className="chatmsg bot">👋 Hi! Tap a topic above or type below. Try “Lost my vehicle”.</div>}
          {chat.filter(m => !m.userId || m.userId === currentUser?.id).map(m => <div key={m.id} className={m.from === 'user' ? 'chatmsg user' : 'chatmsg bot'}>{m.text}</div>)}
        </div>
        <div className="topup">
          <input className="grow" value={supportInput} placeholder="Ask support… e.g. lost my vehicle"
            onChange={e => setSupportInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') askSupport(supportInput) }} aria-label="Support message" />
          <button className="primary" onClick={() => askSupport(supportInput)}>Send</button>
          {chat.some(m => !m.userId || m.userId === currentUser?.id) && <button onClick={() => setChat(chat.filter(m => m.userId && m.userId !== currentUser?.id))}>Clear</button>}
        </div>
        <p className="muted">Still stuck? {settings.supportEmail}</p>
      </div></div>}
    <footer className="sitefooter"><div><strong>ParkEasy</strong><p>Smart parking for Hubli–Dharwad.</p></div><div><strong>Product</strong><p>Live availability · Monthly passes<br/>Owner spaces · Loyalty rewards</p></div><div><strong>Support</strong><p><button className="footerlink" onClick={() => setView('support')}>Help Centre & tickets</button><br/><button className="footerlink" onClick={() => setShowSupport(true)}>Support chat</button><br/><a href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a></p></div><div><strong>Built by</strong><p>Uday Belavadi<br/>SDMCET, Batch of 2027</p></div></footer>
  </div>
}
