import { describe, it, expect } from 'vitest'
import { seedSpots, searchSpots, bookingCost, refundFor, available, analytics } from './logic'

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
  it('booking cost', () => { expect(bookingCost(40,3)).toBe(120) })
  it('refund policy: full >=2h, half <2h, none after start', () => {
    expect(refundFor(120,5)).toBe(120); expect(refundFor(120,1)).toBe(60); expect(refundFor(120,0)).toBe(0)
  })
  it('analytics totals', () => {
    const a = analytics(seedSpots,[{id:'b1',spotId:'s1',spotName:'x',vehicle:'KA01',date:'2026-12-21',startHour:10,hours:2,amount:80,status:'confirmed',createdAt:''}])
    expect(a.earnings).toBe(80); expect(a.bookings).toBe(1); expect(a.totalSpots).toBe(seedSpots.length)
  })
})
