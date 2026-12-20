import { useEffect, useMemo, useState } from 'react'
import { Spot, Booking, Review, Txn, Notice, VehicleType, VEHICLES, seedSpots, seedReviews, seedNotices, searchSpots, suggestions, available, occupancy, dynamicPrice, priceQuote, refundFor, analytics, ratingBreakdown, loyaltyTier, bookingCode, qrPattern, assignSlot, upgradeSpots, uid, inr } from './logic'

function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem('parkeasy:' + key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
const today = () => new Date().toISOString().slice(0, 10)
const AMENITIES = ['EV charging', 'Valet', 'CCTV', '24x7', 'Security', 'Car wash', 'Shuttle']
type View = 'home' | 'bookings' | 'wallet' | 'admin' | 'alerts'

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
  const [maxPrice, setMaxPrice] = useState(60); const [onlyAvail, setOnlyAvail] = useState(false)
  const [sort, setSort] = useState('distance'); const [typeF, setTypeF] = useState(''); const [zoneF, setZoneF] = useState('')
  const [amenityF, setAmenityF] = useState(''); const [vehicleF, setVehicleF] = useState<VehicleType | ''>('')
  const [minRating, setMinRating] = useState(0); const [favOnly, setFavOnly] = useState(false)
  const [mapMode, setMapMode] = useState(true)
  // booking
  const [selected, setSelected] = useState<Spot | null>(null)
  const [pass, setPass] = useState<Booking | null>(null)
  const [vehicle, setVehicle] = useState('KA 05 MN 1234'); const [vehicleType, setVehicleType] = useState<VehicleType>('Car')
  const [date, setDate] = useState(today()); const [startHour, setStartHour] = useState(10); const [hours, setHours] = useState(2)
  const [redeem, setRedeem] = useState(false)
  const [reviewRating, setReviewRating] = useState(5); const [reviewText, setReviewText] = useState('')
  const [topup, setTopup] = useState(200); const [bookingTab, setBookingTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming')
  const [adminSpot, setAdminSpot] = useState('s1'); const [slotCols, setSlotCols] = useState(10)

  useEffect(() => { localStorage.setItem('parkeasy:spots', JSON.stringify(spots)) }, [spots])
  useEffect(() => { localStorage.setItem('parkeasy:bookings', JSON.stringify(bookings)) }, [bookings])
  useEffect(() => { localStorage.setItem('parkeasy:reviews', JSON.stringify(reviews)) }, [reviews])
  useEffect(() => { localStorage.setItem('parkeasy:wallet', JSON.stringify(wallet)) }, [wallet])
  useEffect(() => { localStorage.setItem('parkeasy:txns', JSON.stringify(txns)) }, [txns])
  useEffect(() => { localStorage.setItem('parkeasy:points', JSON.stringify(points)) }, [points])
  useEffect(() => { localStorage.setItem('parkeasy:favourites', JSON.stringify(favourites)) }, [favourites])
  useEffect(() => { localStorage.setItem('parkeasy:notices', JSON.stringify(notices)) }, [notices])
  useEffect(() => { localStorage.setItem('parkeasy:helped', JSON.stringify(helped)) }, [helped])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4000); return () => clearTimeout(t) }, [toast])

  const results = useMemo(() => searchSpots(spots, q, maxPrice, onlyAvail, sort,
    { type: typeF, zone: zoneF, amenity: amenityF, vehicle: vehicleF, minRating, favouritesOnly: favOnly, favourites }),
    [spots, q, maxPrice, onlyAvail, sort, typeF, zoneF, amenityF, vehicleF, minRating, favOnly, favourites])
  const stats = useMemo(() => analytics(spots, bookings), [spots, bookings])
  const sug = useMemo(() => suggestions(spots, q), [spots, q])
  const tier = loyaltyTier(points)
  const unread = notices.filter(n => !n.read).length
  const spotReviews = selected ? reviews.filter(r => r.spotId === selected.id) : []
  const quote = selected ? priceQuote(selected, startHour, hours, vehicleType, redeem ? points : 0) : null
  const zones = [...new Set(spots.map(s => s.zone))]

  function notify(icon: string, title: string, body: string) {
    setNotices(ns => [{ id: uid(), icon, title, body, date: today(), read: false }, ...ns])
  }
  function toggleFav(id: string, name: string) {
    const on = favourites.includes(id)
    setFavourites(on ? favourites.filter(f => f !== id) : [...favourites, id])
    setToast(on ? `Removed ${name} from favourites` : `❤️ ${name} saved to favourites`)
  }
  function book() {
    if (!selected || !quote) return
    if (!selected.vehicles.includes(vehicleType)) { setToast(`❌ ${selected.name} does not support ${vehicleType}`); return }
    if (available(selected) <= 0) { setToast('❌ This lot is full'); return }
    if (!vehicle.trim()) { setToast('❌ Enter vehicle number'); return }
    if (wallet < quote.amount) { setToast(`❌ Insufficient wallet. Add ${inr(quote.amount - wallet)} more.`); setView('wallet'); return }
    const id = uid()
    const b: Booking = { id, code: bookingCode(id + selected.id), spotId: selected.id, spotName: selected.name,
      vehicle: vehicle.toUpperCase(), vehicleType, date, startHour, hours, amount: quote.amount,
      baseAmount: quote.baseAmount, discount: quote.discount, slot: assignSlot(selected, bookings),
      status: 'confirmed', createdAt: new Date().toISOString(), pointsEarned: quote.pointsEarned }
    const pointsUsed = redeem ? Math.floor(quote.pointsDiscount / 10) * 100 : 0
    setBookings([b, ...bookings]); setWallet(wallet - quote.amount)
    setPoints(points - pointsUsed + quote.pointsEarned)
    setTxns([{ id: uid(), label: `Booking ${b.code} · ${selected.name}`, amount: -quote.amount, date: today() }, ...txns])
    setSpots(spots.map(s => s.id === selected.id ? { ...s, bookedSlots: s.bookedSlots + 1 } : s))
    notify('🎟️', 'Booking confirmed', `${selected.name}, slot ${b.slot}, ${date} ${startHour}:00. Show pass ${b.code} at entry.`)
    setSelected(null); setPass(b); setToast(`✅ Booked! +${quote.pointsEarned} loyalty points`)
  }
  function cancel(b: Booking) {
    const hrsBefore = (new Date(`${b.date}T${String(b.startHour).padStart(2, '0')}:00:00`).getTime() - Date.now()) / 36e5
    const refund = refundFor(b.amount, hrsBefore)
    setBookings(bookings.map(x => x.id === b.id ? { ...x, status: 'cancelled' } : x))
    setWallet(wallet + refund); setPoints(Math.max(0, points - b.pointsEarned))
    setTxns([{ id: uid(), label: `Refund ${b.code} · ${b.spotName}`, amount: refund, date: today() }, ...txns])
    setSpots(spots.map(s => s.id === b.spotId ? { ...s, bookedSlots: Math.max(0, s.bookedSlots - 1) } : s))
    notify('↩️', 'Booking cancelled', `${b.spotName} refunded ${inr(refund)} to wallet.`)
    setToast(`✅ Cancelled. Refund ${inr(refund)} to wallet.`)
  }
  function extend(b: Booking) {
    const spot = spots.find(s => s.id === b.spotId); if (!spot) return
    const cost = dynamicPrice(spot, b.startHour + b.hours, b.vehicleType).perHour
    if (wallet < cost) { setToast('❌ Insufficient wallet to extend'); setView('wallet'); return }
    setBookings(bookings.map(x => x.id === b.id ? { ...x, hours: x.hours + 1, amount: x.amount + cost } : x))
    setWallet(wallet - cost)
    setTxns([{ id: uid(), label: `Extend ${b.code} +1h`, amount: -cost, date: today() }, ...txns])
    setToast(`⏰ Extended 1 hour for ${inr(cost)}`)
  }
  function addReview() {
    if (!selected || !reviewText.trim()) { setToast('Write a short review first'); return }
    setReviews([{ id: uid(), spotId: selected.id, author: 'You', rating: reviewRating, text: reviewText, date: today(), helpful: 0 }, ...reviews])
    setSpots(spots.map(s => s.id === selected.id
      ? { ...s, reviews: s.reviews + 1, rating: Math.round(((s.rating * s.reviews + reviewRating) / (s.reviews + 1)) * 10) / 10 } : s))
    setPoints(points + 20); setReviewText(''); setToast('⭐ Review posted. +20 loyalty points!')
  }
  function resetDemo() {
    localStorage.clear(); setSpots(seedSpots); setBookings([]); setReviews(seedReviews); setWallet(500); setPoints(100)
    setFavourites([]); setNotices(seedNotices); setHelped([])
    setTxns([{ id: 't0', label: 'Welcome bonus', amount: 500, date: today() }]); setToast('Demo data reset')
  }
  const shownBookings = bookings.filter(b => bookingTab === 'cancelled' ? b.status === 'cancelled'
    : bookingTab === 'past' ? b.status === 'completed' || (b.status === 'confirmed' && b.date < today())
    : b.status === 'confirmed' && b.date >= today())
  const admin = spots.find(s => s.id === adminSpot) || spots[0]
  const maxDay = Math.max(1, ...stats.byDay.map(d => d.amount))
  const maxHour = Math.max(1, ...stats.byHour)

  return <div className="app">
    <header>
      <div className="brand"><span className="logo">P</span><div><strong>ParkEasy</strong><small>Smart parking · Bengaluru</small></div></div>
      <nav>
        <button className={view === 'home' ? 'active' : ''} onClick={() => setView('home')}>🔍 Find parking</button>
        <button className={view === 'bookings' ? 'active' : ''} onClick={() => setView('bookings')}>🎟️ Bookings ({bookings.filter(b => b.status === 'confirmed').length})</button>
        <button className={view === 'wallet' ? 'active' : ''} onClick={() => setView('wallet')}>👛 {inr(wallet)} · {tier.icon} {points} pts</button>
        <button className={view === 'alerts' ? 'active' : ''} onClick={() => setView('alerts')}>🔔 Alerts{unread ? ` (${unread})` : ''}</button>
        <button className={view === 'admin' ? 'active' : ''} onClick={() => setView('admin')}>🛠️ Admin</button>
      </nav>
    </header>
    {toast && <div className="toast">{toast}</div>}

    {view === 'home' && <>
      <section className="hero">
        <h1>Stop circling.<br />Start parking.</h1>
        <p>Live availability, dynamic pricing, QR entry passes, wallet payments and loyalty rewards across {spots.length} Bengaluru locations — {spots.reduce((a, s) => a + available(s), 0)} slots free right now.</p>
        <div className="searchwrap">
          <div className="searchbar">
            <input placeholder="Search area, zone, amenity… e.g. EV charging" value={q}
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
          <label>Max {inr(maxPrice)}/hr <input type="range" min={15} max={60} step={5} value={maxPrice} onChange={e => setMaxPrice(+e.target.value)} /></label>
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
          <button onClick={() => setMapMode(!mapMode)}>{mapMode ? '🗺️ Hide map' : '🗺️ Show map'}</button>
        </div>
      </section>

      {mapMode && <section className="mapwrap">
        <div className="citymap" role="img" aria-label="Map of Bengaluru parking locations">
          <div className="road h" style={{ top: '40%' }} /><div className="road h" style={{ top: '72%' }} />
          <div className="road v" style={{ left: '45%' }} /><div className="road v" style={{ left: '64%' }} />
          <span className="maplabel" style={{ left: '4%', top: '6%' }}>HEBBAL · NORTH</span>
          <span className="maplabel" style={{ left: '4%', top: '88%' }}>SOUTH BENGALURU</span>
          <span className="maplabel" style={{ right: '4%', top: '6%' }}>WHITEFIELD · EAST</span>
          <span className="you" style={{ left: '44%', top: '46%' }} title="You are here">📍</span>
          {results.map(s => <button key={s.id} className={available(s) > 0 ? 'pin' : 'pin full'}
            style={{ left: s.x + '%', top: s.y + '%' }} title={`${s.name} — ${available(s)} free`}
            onClick={() => setSelected(s)}>{s.image}<small>{available(s)}</small></button>)}
        </div>
        <p className="muted mapnote">Tap a pin to book. Number = slots free. 🔴 full · 📍 you</p>
      </section>}

      <main className="grid">
        {results.map(s => { const av = available(s); const dyn = dynamicPrice(s, new Date().getHours(), vehicleF || 'Car'); return <article key={s.id} className="card">
          <div className="cardtop"><span className="emoji">{s.image}</span>
            <span className={av > 0 ? 'badge green' : 'badge red'}>{av > 0 ? `${av} slots free` : 'Full'}</span>
            <button className="fav" aria-label="Toggle favourite" onClick={() => toggleFav(s.id, s.name)}>{favourites.includes(s.id) ? '❤️' : '🤍'}</button></div>
          <h3>{s.name}</h3><p className="muted">📍 {s.address} · {s.distanceKm} km · {s.zone} zone</p>
          <p>⭐ {s.rating} <span className="muted">({s.reviews} reviews)</span> · {s.type} · clearance {s.clearanceM}m</p>
          <div className="amen">{s.amenities.map(a => <span key={a}>{a}</span>)}</div>
          <p className="muted">Supports: {s.vehicles.join(' · ')}</p>
          <div className="occ"><div style={{ width: occupancy(s) + '%' }} /></div>
          <p className="muted">{occupancy(s)}% occupied · {s.bookedSlots}/{s.totalSlots} slots{s.blockedSlots ? ` · ${s.blockedSlots} blocked` : ''}</p>
          <div className="cardfoot"><div><strong>{inr(dyn.perHour)}<small>/hr now</small></strong>
            <small className="dyn">{dyn.reason}{dyn.perHour !== s.pricePerHour ? ` · base ${inr(s.pricePerHour)}` : ''} · monthly {inr(s.monthlyPass)}</small></div>
            <button className="primary" disabled={av === 0} onClick={() => { setSelected(s); if (vehicleF) setVehicleType(vehicleF) }}>{av === 0 ? 'Full' : 'Book now'}</button></div>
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
          <p className="muted">{VEHICLES.find(v => v.type === b.vehicleType)?.icon} {b.vehicle} · slot <b>{b.slot}</b> · {b.date} · {b.startHour}:00–{b.startHour + b.hours}:00 · {inr(b.amount)}{b.discount ? ` (saved ${inr(b.discount)})` : ''} · +{b.pointsEarned} pts</p></div>
        <span className={b.status === 'confirmed' ? 'badge green' : 'badge red'}>{b.status}</span>
        {b.status === 'confirmed' && <>
          <button onClick={() => setPass(b)}>📱 Entry pass</button>
          <button onClick={() => extend(b)}>⏰ +1 hour</button>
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
        <button className="primary" onClick={() => {
          const cashback = topup >= 500 ? Math.round(topup * 0.05) : 0
          setWallet(wallet + topup + cashback)
          setTxns([{ id: uid(), label: `Wallet top-up${cashback ? ` + ${inr(cashback)} cashback` : ''}`, amount: topup + cashback, date: today() }, ...txns])
          notify('👛', 'Wallet topped up', `Added ${inr(topup)}${cashback ? ` plus ${inr(cashback)} cashback` : ''}.`)
          setToast(`✅ Added ${inr(topup + cashback)} to wallet`)
        }}>Add money{topup >= 500 ? ' (+5% cashback)' : ''}</button></div>
      <h3>How points work</h3>
      <p className="muted">Earn 1 point per ₹10 booked, 20 points per review. Redeem 100 points = ₹10 off at booking. Tiers: 🥉 Bronze → 🥈 Silver (400) → 🥇 Gold (1000) → 💎 Platinum (2000).</p>
      <h3>Transactions</h3>
      {txns.map(t => <div key={t.id} className="txn"><span>{t.label}<small>{t.date}</small></span>
        <strong className={t.amount >= 0 ? 'pos' : 'neg'}>{t.amount >= 0 ? '+' : '−'}{inr(Math.abs(t.amount))}</strong></div>)}
    </main>}

    {view === 'alerts' && <main className="page"><h2>🔔 Notifications</h2>
      {notices.length > 0 && <button onClick={() => setNotices(notices.map(n => ({ ...n, read: true })))}>Mark all read</button>}
      {notices.length === 0 && <p className="empty">No notifications yet.</p>}
      {notices.map(n => <article key={n.id} className={n.read ? 'rowcard' : 'rowcard unread'}>
        <span className="emoji">{n.icon}</span>
        <div className="grow"><strong>{n.title}</strong><p className="muted">{n.body}</p><small className="muted">{n.date}</small></div>
        {!n.read && <button onClick={() => setNotices(notices.map(x => x.id === n.id ? { ...x, read: true } : x))}>Mark read</button>}
      </article>)}
    </main>}

    {view === 'admin' && <main className="page wide"><h2>🛠️ Admin dashboard</h2>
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
          <p className="muted">Busiest: {stats.topSpot}</p></section>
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

      <h3>Slot layout editor</h3>
      <div className="form">
        <label>Location<select value={adminSpot} onChange={e => setAdminSpot(e.target.value)}>
          {spots.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label>Columns<select value={slotCols} onChange={e => setSlotCols(+e.target.value)}>
          {[6, 8, 10, 12, 15].map(n => <option key={n} value={n}>{n} per row</option>)}</select></label>
        <label>Base ₹/hr<input type="number" min={5} max={200} value={admin.pricePerHour}
          onChange={e => setSpots(spots.map(x => x.id === admin.id ? { ...x, pricePerHour: Math.max(5, +e.target.value || 5) } : x))} /></label>
        <label>Total slots<input type="number" min={1} max={500} value={admin.totalSlots}
          onChange={e => setSpots(spots.map(x => x.id === admin.id ? { ...x, totalSlots: Math.max(x.bookedSlots + x.blockedSlots, +e.target.value || 1) } : x))} /></label>
        <label>Blocked slots<input type="number" min={0} max={admin.totalSlots - admin.bookedSlots} value={admin.blockedSlots}
          onChange={e => setSpots(spots.map(x => x.id === admin.id ? { ...x, blockedSlots: Math.min(x.totalSlots - x.bookedSlots, Math.max(0, +e.target.value || 0)) } : x))} /></label>
      </div>
      <p className="muted">🟩 free · 🟥 occupied · ⬛ blocked (maintenance). Click a free slot to block/unblock it. Showing first {Math.min(120, admin.totalSlots)} of {admin.totalSlots} slots · {available(admin)} bookable now.</p>
      <div className="slotgrid" style={{ gridTemplateColumns: `repeat(${slotCols}, 1fr)` }}>
        {Array.from({ length: Math.min(120, admin.totalSlots) }).map((_, i) => {
          const taken = i < Math.round(admin.bookedSlots / admin.totalSlots * Math.min(120, admin.totalSlots))
          const blocked = !taken && i >= Math.min(120, admin.totalSlots) - Math.round(admin.blockedSlots / admin.totalSlots * Math.min(120, admin.totalSlots)) && admin.blockedSlots > 0
          return <button key={i} className={taken ? 'slotcell taken' : blocked ? 'slotcell blocked' : 'slotcell'}
            title={taken ? 'Occupied' : blocked ? 'Blocked — click to unblock' : 'Free — click to block'}
            onClick={() => { if (taken) return
              setSpots(spots.map(x => x.id === admin.id
                ? { ...x, blockedSlots: blocked ? Math.max(0, x.blockedSlots - 1) : Math.min(x.totalSlots - x.bookedSlots, x.blockedSlots + 1) } : x)) }}>
            {admin.zone.slice(0, 1)}{Math.floor(i / slotCols) + 1}-{String(i % slotCols + 1).padStart(2, '0')}</button>
        })}
      </div>
      <h3>All locations</h3>
      {spots.map(s => <article key={s.id} className="rowcard">
        <div className="grow"><strong>{s.image} {s.name}</strong>
          <p className="muted">{s.area} · {available(s)} free / {s.totalSlots} · base {inr(s.pricePerHour)}/hr · now {inr(dynamicPrice(s, new Date().getHours()).perHour)}/hr · monthly {inr(s.monthlyPass)}</p></div>
        <button onClick={() => setAdminSpot(s.id)}>Edit layout</button>
      </article>)}
      <button className="danger" onClick={resetDemo}>Reset demo data</button>
    </main>}

    {pass && <div className="overlay" onClick={() => setPass(null)}>
      <div className="modal passmodal" onClick={e => e.stopPropagation()}>
        <button className="close" onClick={() => setPass(null)}>✕</button>
        <h2>📱 Entry pass</h2>
        <div className="qr" aria-label={`Entry code ${pass.code}`}>
          {qrPattern(pass.code).map((on, i) => <span key={i} className={on ? 'on' : ''} />)}
        </div>
        <p className="passcode">{pass.code}</p>
        <div className="summary"><span>{pass.spotName}</span><strong>Slot {pass.slot}</strong></div>
        <p className="muted">{pass.vehicle} ({pass.vehicleType}) · {pass.date} · {pass.startHour}:00 for {pass.hours}h · paid {inr(pass.amount)}</p>
        <p className="muted">Show this pass at entry. Demo pass generated locally from your booking code.</p>
        <button className="primary big" onClick={() => { setPass(null); setView('bookings') }}>View my bookings</button>
      </div>
    </div>}

    {selected && quote && <div className="overlay" onClick={() => setSelected(null)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <button className="close" onClick={() => setSelected(null)}>✕</button>
        <h2>{selected.image} {selected.name}
          <button className="fav" onClick={() => toggleFav(selected.id, selected.name)}>{favourites.includes(selected.id) ? '❤️' : '🤍'}</button></h2>
        <p className="muted">📍 {selected.address} · ⭐ {selected.rating} ({selected.reviews}) · {available(selected)} slots free · monthly pass {inr(selected.monthlyPass)}</p>
        <div className="amen">{selected.amenities.map(a => <span key={a}>{a}</span>)}</div>
        <div className="vehicles">
          {VEHICLES.map(v => <button key={v.type} disabled={!selected.vehicles.includes(v.type)}
            className={vehicleType === v.type ? 'chip active' : 'chip'} onClick={() => setVehicleType(v.type)}>
            {v.icon} {v.type}{selected.vehicles.includes(v.type) ? '' : ' ✕'}</button>)}
        </div>
        <div className="form">
          <label>Vehicle number<input value={vehicle} onChange={e => setVehicle(e.target.value)} /></label>
          <label>Date<input type="date" min={today()} value={date} onChange={e => setDate(e.target.value)} /></label>
          <label>Start hour<select value={startHour} onChange={e => setStartHour(+e.target.value)}>
            {Array.from({ length: 24 }).map((_, h) => <option key={h} value={h}>{h}:00{(h >= 8 && h <= 11) || (h >= 17 && h <= 20) ? ' 🔥 peak' : ''}</option>)}</select></label>
          <label>Duration<select value={hours} onChange={e => setHours(+e.target.value)}>
            {[1, 2, 3, 4, 6, 8, 12, 24].map(h => <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''}{h >= 8 ? ' (−15%)' : h >= 4 ? ' (−8%)' : ''}</option>)}</select></label>
          <label className="check"><input type="checkbox" checked={redeem} disabled={points < 100}
            onChange={e => setRedeem(e.target.checked)} /> Redeem points ({points} pts = {inr(Math.floor(points / 100) * 10)})</label>
        </div>
        <div className="quote">
          <div><span>{inr(quote.perHour)}/hr × {hours}h ({vehicleType})</span><b>{inr(quote.baseAmount)}</b></div>
          <div className="muted"><span>{quote.reason} · ×{quote.multiplier} dynamic</span><span>base {inr(selected.pricePerHour)}/hr</span></div>
          {quote.longStay > 0 && <div className="pos"><span>Long-stay discount</span><b>−{inr(quote.longStay)}</b></div>}
          {quote.pointsDiscount > 0 && <div className="pos"><span>Points redeemed</span><b>−{inr(quote.pointsDiscount)}</b></div>}
          <div className="total"><span>Total · earn {quote.pointsEarned} pts · wallet {inr(wallet)}</span><strong>{inr(quote.amount)}</strong></div>
        </div>
        <button className="primary big" onClick={book}>Pay from wallet & book</button>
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
    <footer>ParkEasy by Uday Belavadi · React + TypeScript · Dynamic pricing, QR passes, loyalty & analytics · Demo data stored locally</footer>
  </div>
}
