import { describe, it, expect } from 'vitest'
import { seedSpots, searchSpots, bookingCost, refundFor, available, analytics, dynamicPrice, priceQuote, suggestions, qrPattern, bookingCode, loyaltyTier, upgradeSpots, seedUsers, authenticate, validEmail, validPhone, validUpi, validCard, makeOtp, invoiceText, userStats } from './logic'

const booking = (over = {}) => ({ id:'b1', code:'PE-ABC123', spotId:'s1', spotName:'x', vehicle:'KA01', vehicleType:'Car' as const, date:'2026-12-21', startHour:10, hours:2, amount:80, baseAmount:80, discount:0, slot:'C1-043', status:'confirmed' as const, createdAt:'', pointsEarned:8, ...over })

describe('ParkEasy logic', () => {
  it('search filters by area', () => {
    expect(searchSpots(seedSpots,'koramangala',100,false,'price')).toHaveLength(1)
  })
  it('onlyAvailable hides full lots', () => {
    const out = searchSpots(seedSpots,'',100,true,'price')
    expect(out.every(s=>available(s)>0)).toBe(true)
    expect(out.find(s=>s.id==='s5')).toBeUndefined()
  })
  it('price filter and sort', () => {
    const out = searchSpots(seedSpots,'',20,false,'price')
    expect(out[0].pricePerHour).toBeLessThanOrEqual(20)
    expect(out.map(s=>s.pricePerHour)).toEqual([...out.map(s=>s.pricePerHour)].sort((a,b)=>a-b))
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
    expect(suggestions(seedSpots,'kora')).toContain('Koramangala')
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
    const old = [{ ...seedSpots[0], pricePerHour: 99 }] as never[]
    const up = upgradeSpots(old)
    expect(up).toHaveLength(seedSpots.length); expect(up[0].pricePerHour).toBe(99); expect(up[0].zone).toBe('Central')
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
})
