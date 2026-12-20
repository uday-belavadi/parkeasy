import { useEffect, useMemo, useState } from 'react'
import { Spot, Booking, Review, Txn, seedSpots, seedReviews, searchSpots, available, occupancy, bookingCost, refundFor, analytics, uid, inr } from './logic'

function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem('parkeasy:' + key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
const today = () => new Date().toISOString().slice(0,10)

export default function App() {
  const [view, setView] = useState<'home'|'bookings'|'wallet'|'admin'>('home')
  const [spots, setSpots] = useState<Spot[]>(() => load('spots', seedSpots))
  const [bookings, setBookings] = useState<Booking[]>(() => load('bookings', []))
  const [reviews, setReviews] = useState<Review[]>(() => load('reviews', seedReviews))
  const [wallet, setWallet] = useState<number>(() => load('wallet', 500))
  const [txns, setTxns] = useState<Txn[]>(() => load('txns', [{id:'t0',label:'Welcome bonus',amount:500,date:today()}]))
  const [q, setQ] = useState(''); const [maxPrice, setMaxPrice] = useState(60)
  const [onlyAvail, setOnlyAvail] = useState(false); const [sort, setSort] = useState('distance')
  const [selected, setSelected] = useState<Spot|null>(null)
  const [toast, setToast] = useState('')
  // booking form
  const [vehicle, setVehicle] = useState('KA 05 MN 1234'); const [date, setDate] = useState(today())
  const [startHour, setStartHour] = useState(10); const [hours, setHours] = useState(2)
  const [reviewRating, setReviewRating] = useState(5); const [reviewText, setReviewText] = useState('')
  const [topup, setTopup] = useState(200)

  useEffect(()=>{ localStorage.setItem('parkeasy:spots', JSON.stringify(spots)) },[spots])
  useEffect(()=>{ localStorage.setItem('parkeasy:bookings', JSON.stringify(bookings)) },[bookings])
  useEffect(()=>{ localStorage.setItem('parkeasy:reviews', JSON.stringify(reviews)) },[reviews])
  useEffect(()=>{ localStorage.setItem('parkeasy:wallet', JSON.stringify(wallet)) },[wallet])
  useEffect(()=>{ localStorage.setItem('parkeasy:txns', JSON.stringify(txns)) },[txns])
  useEffect(()=>{ if(!toast) return; const t=setTimeout(()=>setToast(''),3500); return ()=>clearTimeout(t) },[toast])

  const results = useMemo(()=>searchSpots(spots,q,maxPrice,onlyAvail,sort),[spots,q,maxPrice,onlyAvail,sort])
  const stats = useMemo(()=>analytics(spots,bookings),[spots,bookings])
  const spotReviews = selected ? reviews.filter(r=>r.spotId===selected.id) : []

  function book() {
    if (!selected) return
    const cost = bookingCost(selected.pricePerHour, hours)
    if (available(selected) <= 0) { setToast('❌ This lot is full'); return }
    if (wallet < cost) { setToast(`❌ Insufficient wallet balance. Add ${inr(cost-wallet)} more.`); setView('wallet'); return }
    if (!vehicle.trim()) { setToast('❌ Enter vehicle number'); return }
    const b: Booking = { id: uid(), spotId: selected.id, spotName: selected.name, vehicle, date, startHour, hours, amount: cost, status:'confirmed', createdAt: new Date().toISOString() }
    setBookings([b,...bookings]); setWallet(wallet-cost)
    setTxns([{id:uid(),label:`Booking · ${selected.name}`,amount:-cost,date:today()},...txns])
    setSpots(spots.map(s=>s.id===selected.id?{...s,bookedSlots:s.bookedSlots+1}:s))
    setSelected(null); setView('bookings'); setToast(`✅ Booked ${selected.name} for ${inr(cost)}`)
  }
  function cancel(b: Booking) {
    const start = new Date(`${b.date}T${String(b.startHour).padStart(2,'0')}:00:00`)
    const hrsBefore = (start.getTime()-Date.now())/36e5
    const refund = refundFor(b.amount, hrsBefore)
    setBookings(bookings.map(x=>x.id===b.id?{...x,status:'cancelled'}:x))
    setWallet(wallet+refund)
    setTxns([{id:uid(),label:`Refund · ${b.spotName}`,amount:refund,date:today()},...txns])
    setSpots(spots.map(s=>s.id===b.spotId?{...s,bookedSlots:Math.max(0,s.bookedSlots-1)}:s))
    setToast(refund===b.amount?`✅ Cancelled. Full refund ${inr(refund)} to wallet.`:`✅ Cancelled. Refund ${inr(refund)} to wallet.`)
  }
  function addReview() {
    if (!selected || !reviewText.trim()) { setToast('Write a short review first'); return }
    setReviews([{id:uid(),spotId:selected.id,author:'You',rating:reviewRating,text:reviewText,date:today()},...reviews])
    setReviewText(''); setToast('⭐ Review posted. Thank you!')
  }
  function resetDemo() {
    localStorage.clear(); setSpots(seedSpots); setBookings([]); setReviews(seedReviews); setWallet(500)
    setTxns([{id:'t0',label:'Welcome bonus',amount:500,date:today()}]); setToast('Demo data reset')
  }

  return <div className="app">
    <header>
      <div className="brand"><span className="logo">P</span><div><strong>ParkEasy</strong><small>Book parking in seconds</small></div></div>
      <nav>
        {(['home','bookings','wallet','admin'] as const).map(v=>
          <button key={v} className={view===v?'active':''} onClick={()=>setView(v)}>
            {v==='home'?'🔍 Find parking':v==='bookings'?`🎟️ My bookings (${bookings.filter(b=>b.status==='confirmed').length})`:v==='wallet'?`👛 ${inr(wallet)}`:'🛠️ Admin'}
          </button>)}
      </nav>
    </header>
    {toast && <div className="toast">{toast}</div>}

    {view==='home' && <>
      <section className="hero">
        <h1>Stop circling.<br/>Start parking.</h1>
        <p>Search live parking spots in Bengaluru, reserve a slot, pay from your wallet — refunds are instant on cancellation.</p>
        <div className="searchbar">
          <input placeholder="Search area, e.g. Koramangala, MG Road…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search parking"/>
          <select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort">
            <option value="distance">Nearest first</option><option value="price">Cheapest first</option><option value="rating">Top rated</option>
          </select>
        </div>
        <div className="filters">
          <label>Max {inr(maxPrice)}/hr <input type="range" min={15} max={60} step={5} value={maxPrice} onChange={e=>setMaxPrice(+e.target.value)}/></label>
          <label className="check"><input type="checkbox" checked={onlyAvail} onChange={e=>setOnlyAvail(e.target.checked)}/> Only available</label>
          <span>{results.length} spot{results.length!==1?'s':''} found</span>
        </div>
      </section>
      <main className="grid">
        {results.map(s=>{ const av=available(s); return <article key={s.id} className="card">
          <div className="cardtop"><span className="emoji">{s.image}</span>
            <span className={av>0?'badge green':'badge red'}>{av>0?`${av} slots free`:'Full'}</span></div>
          <h3>{s.name}</h3><p className="muted">📍 {s.address} · {s.distanceKm} km</p>
          <p>⭐ {s.rating} <span className="muted">({s.reviews} reviews)</span> · {s.type}</p>
          <div className="amen">{s.amenities.map(a=><span key={a}>{a}</span>)}</div>
          <div className="occ"><div style={{width:occupancy(s)+'%'}}/></div>
          <p className="muted">{occupancy(s)}% occupied · {s.bookedSlots}/{s.totalSlots} slots</p>
          <div className="cardfoot"><strong>{inr(s.pricePerHour)}<small>/hr</small></strong>
            <button className="primary" disabled={av===0} onClick={()=>setSelected(s)}>{av===0?'Full':'Book now'}</button></div>
        </article>})}
        {results.length===0 && <p className="empty">No spots match. Try widening the price or clearing search.</p>}
      </main>
    </>}

    {view==='bookings' && <main className="page"><h2>🎟️ My bookings</h2>
      {bookings.length===0 && <p className="empty">No bookings yet. <button className="link" onClick={()=>setView('home')}>Find parking →</button></p>}
      {bookings.map(b=><article key={b.id} className="rowcard">
        <div><strong>{b.spotName}</strong><p className="muted">🚗 {b.vehicle} · {b.date} · {b.startHour}:00 for {b.hours}h · {inr(b.amount)}</p></div>
        <span className={b.status==='confirmed'?'badge green':'badge red'}>{b.status}</span>
        {b.status==='confirmed' && <button className="danger" onClick={()=>cancel(b)}>Cancel & refund</button>}
      </article>)}
      <p className="muted">Refund policy: full refund if cancelled 2+ hours before start, 50% within 2 hours.</p>
    </main>}

    {view==='wallet' && <main className="page"><h2>👛 Wallet</h2>
      <div className="balance"><small>Balance</small><strong>{inr(wallet)}</strong></div>
      <div className="topup">{[100,200,500,1000].map(n=><button key={n} className={topup===n?'chip active':'chip'} onClick={()=>setTopup(n)}>{inr(n)}</button>)}
        <button className="primary" onClick={()=>{setWallet(wallet+topup);setTxns([{id:uid(),label:'Wallet top-up',amount:topup,date:today()},...txns]);setToast(`✅ Added ${inr(topup)} to wallet`)}}>Add money</button></div>
      <h3>Transactions</h3>
      {txns.map(t=><div key={t.id} className="txn"><span>{t.label}<small>{t.date}</small></span><strong className={t.amount>=0?'pos':'neg'}>{t.amount>=0?'+':'−'}{inr(Math.abs(t.amount))}</strong></div>)}
    </main>}

    {view==='admin' && <main className="page"><h2>🛠️ Admin dashboard</h2>
      <div className="stats">
        <div><strong>{stats.totalSpots}</strong><small>Locations</small></div>
        <div><strong>{stats.occupied}/{stats.totalSlots}</strong><small>Slots occupied ({stats.occupancyPct}%)</small></div>
        <div><strong>{stats.bookings}</strong><small>Active bookings</small></div>
        <div><strong>{inr(stats.earnings)}</strong><small>Earnings (this device)</small></div>
        <div><strong>{stats.cancelled}</strong><small>Cancellations</small></div>
      </div>
      <h3>Slot layout & pricing</h3>
      {spots.map(s=><article key={s.id} className="rowcard adminrow">
        <div className="grow"><strong>{s.name}</strong><p className="muted">{s.area} · {available(s)} free of {s.totalSlots}</p>
          <div className="slots">{Array.from({length:Math.min(40,s.totalSlots)}).map((_,i)=>
            <span key={i} className={i<Math.round(occupancy(s)/100*Math.min(40,s.totalSlots))?'slot taken':'slot'} title={i<occupancy(s)?'Occupied':'Free'}/>)}</div></div>
        <label>₹/hr<input type="number" min={5} max={200} value={s.pricePerHour}
          onChange={e=>setSpots(spots.map(x=>x.id===s.id?{...x,pricePerHour:Math.max(5,+e.target.value||5)}:x))}/></label>
        <label>Slots<input type="number" min={1} max={500} value={s.totalSlots}
          onChange={e=>setSpots(spots.map(x=>x.id===s.id?{...x,totalSlots:Math.max(x.bookedSlots,+e.target.value||1)}:x))}/></label>
      </article>)}
      <button className="danger" onClick={resetDemo}>Reset demo data</button>
    </main>}

    {selected && <div className="overlay" onClick={()=>setSelected(null)}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <button className="close" onClick={()=>setSelected(null)}>✕</button>
        <h2>{selected.image} {selected.name}</h2>
        <p className="muted">📍 {selected.address} · ⭐ {selected.rating} ({selected.reviews}) · {available(selected)} slots free</p>
        <div className="form">
          <label>Vehicle number<input value={vehicle} onChange={e=>setVehicle(e.target.value)}/></label>
          <label>Date<input type="date" min={today()} value={date} onChange={e=>setDate(e.target.value)}/></label>
          <label>Start hour<select value={startHour} onChange={e=>setStartHour(+e.target.value)}>
            {Array.from({length:24}).map((_,h)=><option key={h} value={h}>{h}:00</option>)}</select></label>
          <label>Duration<select value={hours} onChange={e=>setHours(+e.target.value)}>
            {[1,2,3,4,6,8,12,24].map(h=><option key={h} value={h}>{h} hour{h>1?'s':''}</option>)}</select></label>
        </div>
        <div className="summary"><span>{inr(selected.pricePerHour)}/hr × {hours}h</span><strong>{inr(bookingCost(selected.pricePerHour,hours))}</strong>
          <span className="muted">Wallet balance {inr(wallet)}</span></div>
        <button className="primary big" onClick={book}>Pay from wallet & book</button>
        <h3>Reviews</h3>
        {spotReviews.length===0 && <p className="muted">No reviews yet — be the first.</p>}
        {spotReviews.map(r=><div key={r.id} className="review"><strong>{'⭐'.repeat(r.rating)} {r.author}</strong><p>{r.text}</p><small>{r.date}</small></div>)}
        <div className="form">
          <label>Your rating<select value={reviewRating} onChange={e=>setReviewRating(+e.target.value)}>
            {[5,4,3,2,1].map(n=><option key={n} value={n}>{n} ⭐</option>)}</select></label>
          <label className="grow">Review<input placeholder="How was the parking?" value={reviewText} onChange={e=>setReviewText(e.target.value)}/></label>
          <button onClick={addReview}>Post review</button>
        </div>
      </div>
    </div>}
    <footer>ParkEasy by Uday Belavadi · React + TypeScript · Demo data stored locally in your browser</footer>
  </div>
}
