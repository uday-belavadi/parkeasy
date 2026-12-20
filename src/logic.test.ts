import { describe, it, expect } from 'vitest'
import { seedSpots, searchSpots, bookingCost, refundFor, available, analytics, dynamicPrice, priceQuote, suggestions, qrPattern, bookingCode, loyaltyTier, upgradeSpots, seedUsers, authenticate, validEmail, validPhone, validUpi, validCard, makeOtp, invoiceText, userStats, vehicleAvailable, vehicleSlots, vehicleBasePrice, createSpot, updateVehicleSlots, isPeakHour, defaultPeak, extensionQuote, applyExtension, bookingEnd, updateVehicleSlots as uvs, slotLayout, recommendSlot, slotMatchesPriority, applySlotEdit, nextSlotIndex, slotIdFor, directionsUrl, availabilityAt, hourlyAvailability, monthlyPassQuote, passValidUntil, normalizePlate, validPlate, addSavedPlate, ownerStats, spotGradient, t as tr, ZONES } from './logic'

const booking = (over = {}) => ({ id:'b1', code:'PE-ABC123', spotId:'s1', spotName:'x', vehicle:'KA01', vehicleType:'Car' as const, date:'2026-12-21', startHour:10, hours:2, amount:80, baseAmount:80, discount:0, slot:'C1-043', status:'confirmed' as const, createdAt:'', pointsEarned:8, ...over })

describe('ParkEasy logic', () => {
  it('search filters by area', () => {
    expect(searchSpots(seedSpots,'vidyanagar',100,false,'price')).toHaveLength(2)
  })
  it('onlyAvailable hides full lots', () => {
    const out = searchSpots(seedSpots,'',100,true,'price')
    expect(out.every(s=>available(s)>0)).toBe(true)
    expect(out.find(s=>s.id==='s5')).toBeUndefined()
  })
  it('price filter and sort', () => {
    const out = searchSpots(seedSpots,'',20,false,'price')
    expect(Math.min(...out[0].vehicles.map(v=>vehicleBasePrice(out[0],v)))).toBeLessThanOrEqual(20)
  })
  it('advanced filters: vehicle, amenity, type, rating, favourites', () => {
    expect(searchSpots(seedSpots,'',100,false,'distance',{vehicle:'Van'}).every(s=>s.vehicles.includes('Van'))).toBe(true)
    expect(searchSpots(seedSpots,'',100,false,'distance',{amenity:'EV charging'}).every(s=>s.amenities.includes('EV charging'))).toBe(true)
    expect(searchSpots(seedSpots,'',100,false,'distance',{type:'Open'}).every(s=>s.type==='Open')).toBe(true)
    expect(searchSpots(seedSpots,'',100,false,'distance',{minRating:4.5}).every(s=>s.rating>=4.5)).toBe(true)
    expect(searchSpots(seedSpots,'',100,false,'distance',{favouritesOnly:true,favourites:['s1','s7']}).map(s=>s.id).sort()).toEqual(['s1','s7'])
  })
  it('booking cost and refund policy', () => {
    expect(bookingCost(40,3)).toBe(120)
    expect(refundFor(120,5)).toBe(120); expect(refundFor(120,1)).toBe(60); expect(refundFor(120,0)).toBe(0)
  })
  it('dynamic pricing: peak+busy costs more than night+empty, bike cheaper than van', () => {
    const busy = seedSpots.find(s=>s.id==='s8')!, empty = seedSpots.find(s=>s.id==='s10')!
    expect(dynamicPrice(busy,9).perHour).toBeGreaterThan(dynamicPrice(empty,2).perHour)
    expect(dynamicPrice(busy,10,'Bike').perHour).toBeLessThan(dynamicPrice(busy,10,'Van').perHour)
  })
  it('quote applies long-stay and points discounts, earns points', () => {
    const s = seedSpots[0], q = priceQuote(s,14,8,'Car',500)
    expect(q.longStay).toBeGreaterThan(0); expect(q.pointsDiscount).toBe(50)
    expect(q.amount).toBe(q.baseAmount - q.discount); expect(q.pointsEarned).toBe(Math.floor(q.amount/10))
  })
  it('suggestions, codes, QR pattern, loyalty tiers', () => {
    expect(suggestions(seedSpots,'vidya')).toContain('Vidyanagar')
    expect(bookingCode('abc')).toMatch(/^PE-[A-Z0-9]{6}$/)
    expect(qrPattern('PE-ABC123')).toHaveLength(441)
    expect(qrPattern('PE-ABC123')).toEqual(qrPattern('PE-ABC123'))
    expect(loyaltyTier(100).name).toBe('Bronze'); expect(loyaltyTier(2500).name).toBe('Platinum')
  })
  it('analytics totals and charts data', () => {
    const a = analytics(seedSpots,[booking()])
    expect(a.earnings).toBe(80); expect(a.bookings).toBe(1); expect(a.totalSpots).toBe(seedSpots.length)
    expect(a.byHour[10]).toBe(1); expect(a.byDay[0].amount).toBe(80)
  })
  it('upgradeSpots fills new fields for old saved data', () => {
    const oldSpot = { ...seedSpots[0], pricePerHour: 99 } as Record<string, unknown>; delete oldSpot.slotConfig; delete oldSpot.peak
    const old = [oldSpot] as never[]
    const up = upgradeSpots(old)
    expect(up).toHaveLength(seedSpots.length); expect(up[0].pricePerHour).toBe(99); expect(up[0].zone).toBe('Hubli'); expect(up[0].name).toContain('KLE Tech')
  })

  it('auth: demo user and admin login, wrong password rejected', () => {
    expect(authenticate(seedUsers,'user@parkeasy.in','user123')?.role).toBe('user')
    expect(authenticate(seedUsers,'admin@parkeasy.in','admin123')?.role).toBe('admin')
    expect(authenticate(seedUsers,'user@parkeasy.in','wrong')).toBeNull()
    expect(validEmail('a@b.in')).toBe(true); expect(validEmail('nope')).toBe(false)
    expect(validPhone('9876543210')).toBe(true); expect(validPhone('12345')).toBe(false)
  })
  it('payments: UPI/card validation, OTP, invoice, user stats', () => {
    expect(validUpi('uday@okhdfc')).toBe(true); expect(validUpi('uday')).toBe(false)
    expect(validCard('4242 4242 4242 4242','12/28','123')).toBe(true)
    expect(validCard('4242 4242 4242 4241','12/28','123')).toBe(false)
    expect(makeOtp('x')).toMatch(/^\d{6}$/)
    const pay = { id:'p1', invoiceId:'INV-ABC123', userId:'u-demo', userName:'Uday', label:'Parking', amount:80, method:'UPI' as const, detail:'uday@okhdfc', status:'success' as const, date:'2026-12-20' }
    expect(invoiceText(pay)).toContain('INV-ABC123')
    expect(userStats([booking({userId:'u-demo'})],[pay],'u-demo').spent).toBe(80)
  })

  it('per-vehicle slots: separate pools, prices, availability', () => {
    const s = seedSpots[0]
    expect(s.slotConfig.Bike.total).toBeGreaterThan(0)
    expect(s.slotConfig.Car.total).toBeGreaterThan(s.slotConfig.Bike.total)
    expect(vehicleBasePrice(s,'Bike')).toBeLessThan(vehicleBasePrice(s,'Car'))
    expect(vehicleBasePrice(s,'Van')).toBeGreaterThan(vehicleBasePrice(s,'Car'))
    expect(s.totalSlots).toBe(Object.values(s.slotConfig).reduce((a,c)=>a+c.total,0))
    // vehicle filter uses that pool: full Car but free Bike still shows for Bike
    const mixed = updateVehicleSlots(s,'Car',{booked:vehicleSlots(s,'Car').total})
    expect(vehicleAvailable(mixed,'Car')).toBe(0); expect(vehicleAvailable(mixed,'Bike')).toBeGreaterThan(0)
    expect(searchSpots([mixed],'',200,true,'distance',{vehicle:'Bike'})).toHaveLength(1)
    expect(searchSpots([mixed],'',200,true,'distance',{vehicle:'Car'})).toHaveLength(0)
  })
  it('admin createSpot + updateVehicleSlots clamp and sync totals', () => {
    const cfg = { Bike:{total:20,booked:0,blocked:0,pricePerHour:10}, Car:{total:30,booked:5,blocked:2,pricePerHour:25},
      'EV Car':{total:8,booked:0,blocked:0,pricePerHour:30}, SUV:{total:0,booked:0,blocked:0,pricePerHour:35},
      Van:{total:4,booked:0,blocked:0,pricePerHour:45} }
    const s = createSpot({name:'New Lot',area:'Vidyanagar',address:'Gokul Road',zone:'Hubli',type:'Covered',
      amenities:['CCTV'],slotConfig:cfg,peak:defaultPeak()},'loc-test')
    expect(s.totalSlots).toBe(62); expect(s.vehicles).not.toContain('SUV')
    expect(vehicleAvailable(s,'Car')).toBe(23)
    const up = updateVehicleSlots(s,'Bike',{total:10,booked:99,pricePerHour:12})
    expect(vehicleSlots(up,'Bike')).toEqual({total:10,booked:10,blocked:0,pricePerHour:12})
    expect(up.totalSlots).toBe(52)
    // admin-added location survives upgradeSpots (localStorage reload)
    expect(upgradeSpots([s]).find(x=>x.id==='loc-test')?.name).toBe('New Lot')
  })
  it('timing peak pricing: configurable windows + multiplier, same for user quote', () => {
    const s = { ...seedSpots[0], peak:{enabled:true,morningStart:8,morningEnd:11,eveningStart:17,eveningEnd:20,multiplier:1.5} }
    expect(isPeakHour(s,9)).toBe(true); expect(isPeakHour(s,14)).toBe(false); expect(isPeakHour(s,18)).toBe(true)
    const peak = dynamicPrice(s,9,'Car'), off = dynamicPrice(s,14,'Car')
    expect(peak.peak).toBe(true); expect(peak.perHour).toBeGreaterThan(off.perHour)
    expect(peak.reason).toContain('peak timing')
    expect(priceQuote(s,9,2,'Bike').perHour).toBe(dynamicPrice(s,9,'Bike').perHour)
    const noPeak = { ...s, peak:{...s.peak,enabled:false} }
    expect(dynamicPrice(noPeak,9,'Car').peak).toBe(false)
  })

  it('extend timing: 1/2/4h priced per added hour at vehicle/peak rate', () => {
    const s = seedSpots[0] // KLE Tech, Car base 20
    const b = booking({ date:'2026-12-21', startHour:16, hours:1 }) // ends 17:00, peak starts
    const now = new Date('2026-12-21T16:30:00')
    const q1 = extensionQuote(s, b, 1, [b], now), q2 = extensionQuote(s, b, 2, [b], now), q4 = extensionQuote(s, b, 4, [b], now)
    expect(q1.ok && q2.ok && q4.ok).toBe(true)
    expect(q1.breakdown).toHaveLength(1); expect(q1.breakdown[0].peak).toBe(true)
    expect(q1.amount).toBe(dynamicPrice(s,17,'Car').perHour)
    expect(q2.amount).toBe(q1.amount + dynamicPrice(s,18,'Car').perHour)
    expect(q4.newHours).toBe(5); expect(bookingEnd(applyExtension(b,q4,'INV-X'))).toEqual(q4.newEnd)
    const done = applyExtension(b, q2, 'INV-EXT1')
    expect(done.hours).toBe(3); expect(done.amount).toBe(b.amount + q2.amount)
    expect(done.extensions).toEqual([{hours:2, amount:q2.amount, date:done.extensions![0].date, invoiceId:'INV-EXT1'}])
    expect(done.pointsEarned).toBe(b.pointsEarned + q2.pointsEarned)
    // bike extension cheaper than car at same location/time
    expect(extensionQuote(s, booking({vehicleType:'Bike',date:'2026-12-21',startHour:16,hours:1}), 2, [], now).amount)
      .toBeLessThan(q2.amount)
  })
  it('extend timing: availability + invalid cases refused', () => {
    const s = seedSpots[2]
    const b = booking({ spotId:s.id, date:'2026-12-21', startHour:10, hours:2 })
    const now = new Date('2026-12-21T11:00:00')
    expect(extensionQuote(s, b, 3, [b], now).ok).toBe(false) // only 1/2/4
    expect(extensionQuote(s, booking({spotId:s.id,status:'cancelled'}), 1, [], now).ok).toBe(false)
    expect(extensionQuote(s, b, 1, [b], new Date('2026-12-21T13:00:00')).ok).toBe(false) // already ended
    // pool fully booked by others in extension window
    const cap = s.slotConfig.Car.total - s.slotConfig.Car.blocked
    const others = Array.from({length:cap}, (_,i)=>booking({id:'o'+i, spotId:s.id, date:'2026-12-21', startHour:12, hours:4}))
    const full = extensionQuote(s, b, 2, [b, ...others], now)
    expect(full.ok).toBe(false); expect(full.reason).toContain('fully booked')
    // one free slot in window -> ok; blocked-out pool -> refused
    expect(extensionQuote(s, b, 2, [b, ...others.slice(1)], now).ok).toBe(true)
    const blocked = uvs(s, 'Car', { total:5, booked:0, blocked:5 })
    expect(extensionQuote(blocked, b, 1, [b], now).ok).toBe(false)
    // crosses midnight: end label/date rolls to next day
    const late = booking({ spotId:s.id, date:'2026-12-21', startHour:22, hours:1 })
    const q = extensionQuote(s, late, 2, [late], new Date('2026-12-21T22:30:00'))
    expect(q.ok).toBe(true); expect(q.newEnd.getDate()).toBe(22); expect(q.breakdown[1].hour).toBe(0)
  })

  it('slot selection: layout status counts + attributes per vehicle pool', () => {
    const s = seedSpots[0], cfg = vehicleSlots(s, 'Car')
    const layout = slotLayout(s, 'Car')
    expect(layout).toHaveLength(cfg.total)
    expect(layout.filter(x=>x.status==='occupied')).toHaveLength(cfg.booked)
    expect(layout.filter(x=>x.status==='blocked')).toHaveLength(cfg.blocked)
    expect(layout.filter(x=>x.status==='free')).toHaveLength(vehicleAvailable(s,'Car'))
    expect(layout[0].attributes.join(' ')).toContain('Ground floor')
    expect(layout.some(x=>x.evCharger)).toBe(true)
    expect(layout.every(x=>x.label.length>3 && x.entryDistanceM>0)).toBe(true)
    // bike pool is separate with its own labels
    expect(slotLayout(s,'Bike')[0].label).not.toBe(layout[0].label)
  })
  it('slot priority: nearest/cheapest/EV/covered/ground recommendations', () => {
    const s = seedSpots[0], layout = slotLayout(s, 'Car')
    const free = layout.filter(x=>x.status==='free')
    expect(recommendSlot(layout,'nearest')!.entryDistanceM)
      .toBe(Math.min(...free.map(x=>x.entryDistanceM)))
    expect(recommendSlot(layout,'cheapest')!.premiumPerHour)
      .toBe(Math.min(...free.map(x=>x.premiumPerHour)))
    expect(recommendSlot(layout,'ev')!.evCharger).toBe(true)
    expect(recommendSlot(layout,'covered')!.covered).toBe(true)
    expect(recommendSlot(layout,'ground')!.groundFloor).toBe(true)
    expect(recommendSlot(layout,'recommended')!.status).toBe('free')
    expect(slotMatchesPriority(recommendSlot(layout,'ev')!, 'ev')).toBe(true)
    // no matching free slot -> null, not a fake recommendation
    const noEv = layout.map(x=>({ ...x, evCharger:false }))
    expect(recommendSlot(noEv,'ev')).toBeNull()
  })
  it('selected slot is occupied for overlapping bookings, free otherwise; premium in quote', () => {
    const s = seedSpots[0]
    const rec = recommendSlot(slotLayout(s,'Car'),'nearest')!
    const b = booking({ slot: rec.label, slotId: rec.id, slotPriority:'nearest' as const,
      slotAttributes: rec.attributes, slotPremiumPerHour: rec.premiumPerHour, date:'2026-12-21', startHour:10, hours:2 })
    const during = slotLayout(s,'Car',[b],{date:'2026-12-21',startHour:11,hours:1})
    expect(during.find(x=>x.id===rec.id)!.status).toBe('occupied')
    expect(during.find(x=>x.id===rec.id)!.bookedByCode).toBe(b.code)
    const after = slotLayout(s,'Car',[b],{date:'2026-12-21',startHour:14,hours:1})
    // pool booked count still applies, but this slot is no longer tied to the booking
    expect(after.find(x=>x.id===rec.id)!.bookedByCode).toBeUndefined()
    const q0 = priceQuote(s,14,2,'Car',0,0), q1 = priceQuote(s,14,2,'Car',0,5)
    expect(q1.perHour).toBe(q0.perHour+5); expect(q1.amount).toBeGreaterThan(q0.amount)
  })
  it('admin slot edits: create in empty space, edit attributes, block, delete', () => {
    let s = seedSpots[2]
    const before = vehicleSlots(s,'Car').total
    const idx = nextSlotIndex(s,'Car')
    s = applySlotEdit(s, slotIdFor(s,'Car',idx), { label:'VIP-1', premiumPerHour:20, evCharger:true, covered:true, nearEntry:true })
    s = uvs(s,'Car',{ total: before+1 })
    let layout = slotLayout(s,'Car')
    const vip = layout.find(x=>x.label==='VIP-1')!
    expect(vip).toBeDefined(); expect(vip.premiumPerHour).toBe(20); expect(vip.evCharger).toBe(true)
    expect(layout).toHaveLength(before+1)
    // block it (pool blocked count +1) -> status blocked, not recommendable
    s = applySlotEdit(s, vip.id, { blocked:true })
    s = uvs(s,'Car',{ blocked: vehicleSlots(s,'Car').blocked+1 })
    layout = slotLayout(s,'Car')
    expect(layout.find(x=>x.id===vip.id)!.status).toBe('blocked')
    // delete it -> gone, total back down, next index moves past the deleted slot
    s = applySlotEdit(s, vip.id, { deleted:true, blocked:false })
    s = uvs(s,'Car',{ total: vehicleSlots(s,'Car').total-1, blocked: vehicleSlots(s,'Car').blocked-1 })
    layout = slotLayout(s,'Car')
    expect(layout.find(x=>x.id===vip.id)).toBeUndefined()
    expect(layout).toHaveLength(before)
    expect(nextSlotIndex(s,'Car')).toBe(idx+1)
  })
})

describe('Hubli-Dharwad + suggested features', () => {
  it('16 real Hubli-Dharwad locations, 8 per zone', () => {
    expect(seedSpots).toHaveLength(16)
    expect(seedSpots.filter(s=>s.zone==='Hubli')).toHaveLength(8)
    expect(seedSpots.filter(s=>s.zone==='Dharwad')).toHaveLength(8)
    expect(ZONES).toEqual(['Hubli','Dharwad'])
    const names = seedSpots.map(s=>s.name).join(' ')
    for (const n of ['KLE Tech','Gokul Road','Hubli Railway Station','CBT Hubli','Deshpande Nagar',
      'Akshay Colony','Tarihal','SDMCET','Jubilee Circle','Court Circle','Dharwad Railway Station',
      'Karnatak University','Sattur','Kelgeri','NTTF']) expect(names).toContain(n)
    expect(seedSpots.every(s=>['Hubballi','Dharwad'].includes(s.city))).toBe(true)
    expect(searchSpots(seedSpots,'',200,false,'distance',{zone:'Dharwad'})).toHaveLength(8)
    expect(searchSpots(seedSpots,'sdmcet',200,false,'distance')).toHaveLength(1)
  })
  it('directions link is a Google Maps query with real address', () => {
    const url = directionsUrl(seedSpots.find(s=>s.id==='s9')!)
    expect(url).toContain('google.com/maps/search')
    expect(decodeURIComponent(url)).toContain('SDMCET')
    expect(decodeURIComponent(url)).toContain('Dharwad')
  })
  it('date/time availability respects overlapping bookings', () => {
    const s = seedSpots[0]
    const before = availabilityAt(s,'Car',[],'2026-12-22',10,2)
    const b = booking({ date:'2026-12-22', startHour:10, hours:2 })
    const during = availabilityAt(s,'Car',[b],'2026-12-22',11,1)
    expect(before.free).toBeGreaterThan(0)
    expect(during.occupied).toBeGreaterThanOrEqual(before.occupied)
    expect(hourlyAvailability(s,'Car',[],'2026-12-22')).toHaveLength(24)
    expect(hourlyAvailability(s,'Car',[],'2026-12-22')[9].peak).toBe(true)
  })
  it('monthly pass quote, validity, saved plates', () => {
    const s = seedSpots[0], q = monthlyPassQuote(s,'Car')
    expect(q.amount).toBe(1200); expect(q.validDays).toBe(30); expect(q.savings).toBeGreaterThan(0)
    expect(monthlyPassQuote(s,'Bike').amount).toBeLessThan(q.amount)
    expect(passValidUntil('2026-12-21')).toBe('2027-01-20')
    expect(normalizePlate('ka25mn1234')).toBe('KA 25 MN 1234')
    expect(validPlate('KA 25 MN 1234')).toBe(true); expect(validPlate('hello')).toBe(false)
    expect(addSavedPlate(['KA 25 MN 1234'],'ka25mn1234')).toHaveLength(1)
    expect(addSavedPlate([],'KA25AB2027')).toEqual(['KA 25 AB 2027'])
  })
  it('owner stats: earnings, fee, payout from bookings + passes', () => {
    const cfg = seedSpots[0].slotConfig
    const own = createSpot({name:'My Space',area:'Vidyanagar',address:'Vidyanagar, Hubballi',zone:'Hubli',
      type:'Open',amenities:[],slotConfig:cfg,peak:defaultPeak(),ownerId:'u-owner',ownerName:'Owner'},'own-1')
    const b = booking({ spotId:'own-1', amount:200 })
    const pass = { id:'p1', code:'PE-PASS1', userId:'u-demo', userName:'Uday', spotId:'own-1',
      spotName:'My Space', vehicle:'KA 25 MN 1234', vehicleType:'Car' as const,
      startDate:'2026-12-21', validUntil:'2027-01-20', amount:1000, status:'active' as const }
    const os = ownerStats([own],[b],[pass],'u-owner')
    expect(os.locations).toBe(1); expect(os.earnings).toBe(1200)
    expect(os.platformFee).toBe(120); expect(os.payout).toBe(1080)
    expect(authenticate(seedUsers,'owner@parkeasy.in','owner123')?.role).toBe('owner')
  })
  it('photo placeholder gradient + Kannada/Hindi/English strings', () => {
    expect(spotGradient(seedSpots[0])).toContain('linear-gradient')
    expect(spotGradient(seedSpots[0])).toBe(spotGradient(seedSpots[0]))
    expect(tr('en','bookNow')).toBe('Book now')
    expect(tr('kn','bookNow')).toContain('ಬುಕ್')
    expect(tr('hi','bookNow')).toContain('बुक')
    expect(tr('kn','tagline')).toContain('ಹುಬ್ಬಳ್ಳಿ')
  })
})

describe('recurring, EV, add-ons, cheapest, support, referral', () => {
  it('pre-book tomorrow + recurring daily/weekdays dates', async () => {
    const { recurringDates, tomorrow, addDays } = await import('./logic')
    expect(tomorrow(new Date('2026-12-21T10:00:00'))).toBe('2026-12-22')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(recurringDates('2026-12-21', 'once', 7)).toEqual(['2026-12-21'])
    expect(recurringDates('2026-12-21', 'daily', 3)).toEqual(['2026-12-21','2026-12-22','2026-12-23'])
    // 2026-12-25 is Friday, 26-27 weekend -> weekdays skips to Mon 28
    expect(recurringDates('2026-12-25', 'weekdays', 3)).toEqual(['2026-12-25','2026-12-28','2026-12-29'])
    expect(recurringDates('2026-12-26', 'weekdays', 2)).toEqual(['2026-12-28','2026-12-29'])
  })
  it('EV charging kWh price + valet/car-wash add-ons', async () => {
    const { evChargingQuote, evPricePerKwh, addOnQuote, addOnLabel, ADD_ON_PRICES } = await import('./logic')
    const evSpot = seedSpots.find(s => s.amenities.includes('EV charging'))!
    const plain = seedSpots.find(s => !s.amenities.includes('EV charging'))!
    expect(evPricePerKwh(evSpot)).toBe(16); expect(evPricePerKwh(plain)).toBe(22)
    expect(evChargingQuote(evSpot, 20)).toMatchObject({ kwh: 20, pricePerKwh: 16, amount: 320 })
    const a = addOnQuote(evSpot, { valet: true, carWash: true, evKwh: 10 })
    expect(a.total).toBe(ADD_ON_PRICES.valet + ADD_ON_PRICES.carWash + 160)
    expect(addOnLabel(a)).toContain('Valet'); expect(addOnLabel(a)).toContain('10 kWh')
    expect(addOnQuote(evSpot, {}).total).toBe(0)
  })
  it('price comparison + cheapest nearby alert', async () => {
    const { priceComparison, cheapestNearby } = await import('./logic')
    const rows = priceComparison(seedSpots, 'Car', 14)
    expect(rows.length).toBeGreaterThan(5)
    expect(rows[0].perHour).toBe(Math.min(...rows.map(r => r.perHour)))
    const c = cheapestNearby(seedSpots, 'Car', 14, rows[rows.length - 1].spot.id)
    expect(c.cheapest!.spot.id).toBe(rows[0].spot.id)
    expect(c.savingPerHour).toBe(rows[rows.length - 1].perHour - rows[0].perHour)
    expect(cheapestNearby(seedSpots, 'Car', 14, rows[0].spot.id).isCheapest).toBe(true)
    expect(c.alert).toContain('cheaper')
  })
  it('support bot: lost vehicle, refund, EV, recurring', async () => {
    const { supportReply, lostVehicleHelp } = await import('./logic')
    const b = booking({ userId: 'u-demo', slot: 'CC-G-007', vehicle: 'KA 25 MN 1234' })
    const lost = supportReply('I lost my vehicle', { bookings: [b], spots: seedSpots, userId: 'u-demo' })
    expect(lost).toContain('CC-G-007'); expect(lost).toContain('KA 25 MN 1234')
    expect(lostVehicleHelp([], seedSpots, 'u-demo')).toContain('No active booking')
    expect(supportReply('refund please')).toContain('full refund')
    expect(supportReply('EV charging price?')).toContain('kWh')
    expect(supportReply('daily recurring booking')).toContain('Weekdays')
    expect(supportReply('valet and car wash')).toContain('₹99')
  })
  it('referral: code, both earn points, self/duplicate rejected', async () => {
    const { referralCodeFor, applyReferral, REFERRAL_POINTS } = await import('./logic')
    const [demo, admin] = seedUsers
    const code = referralCodeFor(demo)
    expect(code).toMatch(/^PE-[A-Z]{4}-[A-Z0-9]{4}$/)
    const r = applyReferral(seedUsers, code.toLowerCase(), admin.id)
    expect(r.ok).toBe(true)
    expect(r.users.find(u => u.id === demo.id)!.points).toBe(demo.points + REFERRAL_POINTS)
    expect(r.users.find(u => u.id === admin.id)!.points).toBe(admin.points + REFERRAL_POINTS)
    expect(r.users.find(u => u.id === admin.id)!.referredBy).toBe(demo.id)
    expect(applyReferral(seedUsers, code, demo.id).ok).toBe(false) // own code
    expect(applyReferral(r.users, code, admin.id).ok).toBe(false) // already applied
    expect(applyReferral(seedUsers, 'PE-NOPE-0000', admin.id).ok).toBe(false)
  })
})

describe('support page tickets and FAQ', () => {
  it('help topics and searchable FAQ cover required areas', async () => {
    const { HELP_TOPICS, SUPPORT_FAQS, searchFaqs } = await import('./logic')
    expect(HELP_TOPICS.map(t => t.id)).toEqual(expect.arrayContaining(
      ['booking', 'payment', 'refund', 'lost-vehicle', 'ev']))
    expect(SUPPORT_FAQS.length).toBeGreaterThanOrEqual(10)
    expect(searchFaqs('refund').every(f => /refund/i.test(f.q + f.a))).toBe(true)
    expect(searchFaqs('', 'ev').length).toBeGreaterThanOrEqual(2)
    expect(searchFaqs('not-a-real-topic')).toEqual([])
  })
  it('creates, validates, lists and updates local tickets', async () => {
    const { createSupportTicket, validateTicket, updateTicketStatus, visibleTickets } = await import('./logic')
    const user = { id: 'u1', name: 'Uday', email: 'user@parkeasy.in', role: 'user' as const }
    expect(validateTicket({ subject: 'Hi', message: 'short' })).toContain('subject')
    expect(validateTicket({ subject: 'Refund issue', message: 'Refund has not reached my wallet yet' })).toBe('')
    const ticket = createSupportTicket({ id: 'ticket-1', user, topic: 'refund', priority: 'high',
      subject: ' Refund issue ', message: ' Refund has not reached my wallet yet ',
      bookingCode: ' pe-abc123 ', date: '2026-12-21' })
    expect(ticket).toMatchObject({ status: 'open', subject: 'Refund issue', bookingCode: 'PE-ABC123' })
    expect(ticket.code).toMatch(/^SUP-[A-Z0-9]{6}$/)
    expect(visibleTickets([ticket], user)).toEqual([ticket])
    expect(visibleTickets([ticket], { id: 'other', role: 'user' })).toEqual([])
    expect(visibleTickets([ticket], { id: 'admin', role: 'admin' })).toEqual([ticket])
    const resolved = updateTicketStatus([ticket], ticket.id, 'resolved', '2026-12-22')[0]
    expect(resolved.status).toBe('resolved'); expect(resolved.updatedAt).toBe('2026-12-22')
    expect(resolved.reply).toContain('resolved')
  })
})

describe('review fixes', () => {
  it('peak window end is exclusive, local date does not shift', async () => {
    const { isPeakHour, localDateString, tomorrow } = await import('./logic')
    const s = seedSpots[0]
    expect(isPeakHour(s, 8)).toBe(true); expect(isPeakHour(s, 11)).toBe(false)
    expect(isPeakHour(s, 17)).toBe(true); expect(isPeakHour(s, 20)).toBe(false)
    expect(localDateString(new Date(2026, 11, 21, 0, 30))).toBe('2026-12-21')
    expect(tomorrow(new Date(2026, 11, 21, 23, 30))).toBe('2026-12-22')
  })
  it('phone validation rejects junk, accepts +91', async () => {
    const { validPhone } = await import('./logic')
    expect(validPhone('+91 98765 43210')).toBe(true)
    expect(validPhone('123456789012')).toBe(false)
    expect(validPhone('5876543210')).toBe(false)
  })
  it('lost vehicle picks latest booking by start time', async () => {
    const { lostVehicleHelp } = await import('./logic')
    const early = booking({ id:'a', userId:'u1', slot:'EARLY', date:'2026-12-21', startHour:9 })
    const late = booking({ id:'b', userId:'u1', slot:'LATE', date:'2026-12-21', startHour:10 })
    expect(lostVehicleHelp([early, late], seedSpots, 'u1')).toContain('LATE')
  })
  it('admin slot edits clamp NaN / invalid values', async () => {
    const { updateVehicleSlots, vehicleSlots } = await import('./logic')
    const s = updateVehicleSlots(seedSpots[0], 'Car', { total: NaN, booked: NaN, pricePerHour: Infinity })
    const c = vehicleSlots(s, 'Car')
    expect(Number.isFinite(c.total) && Number.isFinite(c.booked) && Number.isFinite(c.pricePerHour)).toBe(true)
  })
})
