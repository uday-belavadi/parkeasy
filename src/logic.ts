export interface Spot {
  id: string; name: string; area: string; city: string; address: string;
  pricePerHour: number; totalSlots: number; bookedSlots: number;
  rating: number; reviews: number; amenities: string[]; type: 'Covered' | 'Open' | 'Basement';
  distanceKm: number; image: string;
}
export interface Booking {
  id: string; spotId: string; spotName: string; vehicle: string; date: string;
  startHour: number; hours: number; amount: number; status: 'confirmed' | 'cancelled';
  createdAt: string;
}
export interface Review { id: string; spotId: string; author: string; rating: number; text: string; date: string }
export interface Txn { id: string; label: string; amount: number; date: string }

export const seedSpots: Spot[] = [
  { id:'s1', name:'MG Road Central Parking', area:'MG Road', city:'Bengaluru', address:'12 MG Road, near Trinity Metro', pricePerHour:40, totalSlots:60, bookedSlots:42, rating:4.6, reviews:128, amenities:['CCTV','EV charging','24x7','Covered'], type:'Covered', distanceKm:0.8, image:'🅿️' },
  { id:'s2', name:'Koramangala Forum Lot', area:'Koramangala', city:'Bengaluru', address:'Hosur Road, Koramangala 5th Block', pricePerHour:50, totalSlots:120, bookedSlots:97, rating:4.4, reviews:342, amenities:['CCTV','Valet','EV charging'], type:'Basement', distanceKm:2.1, image:'🏬' },
  { id:'s3', name:'Indiranagar 100 Ft Road', area:'Indiranagar', city:'Bengaluru', address:'100 Feet Road, Indiranagar', pricePerHour:30, totalSlots:40, bookedSlots:18, rating:4.2, reviews:86, amenities:['CCTV','24x7'], type:'Open', distanceKm:3.4, image:'🌳' },
  { id:'s4', name:'Whitefield Tech Park P2', area:'Whitefield', city:'Bengaluru', address:'ITPL Main Road, Whitefield', pricePerHour:25, totalSlots:200, bookedSlots:151, rating:4.5, reviews:210, amenities:['CCTV','EV charging','Covered','Security'], type:'Covered', distanceKm:5.2, image:'🏢' },
  { id:'s5', name:'HSR Layout Sector 1', area:'HSR Layout', city:'Bengaluru', address:'27th Main, HSR Sector 1', pricePerHour:20, totalSlots:35, bookedSlots:35, rating:4.0, reviews:54, amenities:['Security'], type:'Open', distanceKm:4.0, image:'🏘️' },
  { id:'s6', name:'Electronic City Phase 1', area:'Electronic City', city:'Bengaluru', address:'Hosur Road, E-City Phase 1', pricePerHour:15, totalSlots:150, bookedSlots:64, rating:4.3, reviews:167, amenities:['CCTV','Covered','24x7'], type:'Basement', distanceKm:7.8, image:'💻' },
  { id:'s7', name:'Jayanagar 4th Block', area:'Jayanagar', city:'Bengaluru', address:'9th Main, Jayanagar 4th Block', pricePerHour:20, totalSlots:50, bookedSlots:22, rating:4.7, reviews:93, amenities:['CCTV','Security','EV charging'], type:'Open', distanceKm:3.9, image:'🌿' },
  { id:'s8', name:'Hebbal Flyover Parking', area:'Hebbal', city:'Bengaluru', address:'Bellary Road, Hebbal', pricePerHour:35, totalSlots:80, bookedSlots:71, rating:4.1, reviews:61, amenities:['24x7','CCTV'], type:'Covered', distanceKm:6.3, image:'🌉' },
];

export const seedReviews: Review[] = [
  { id:'r1', spotId:'s1', author:'Priya S.', rating:5, text:'Booked in under a minute, slot was ready when I arrived. EV charging worked great.', date:'2026-12-12' },
  { id:'r2', spotId:'s1', author:'Rahul M.', rating:4, text:'Clean and secure. Entry gets busy on weekends.', date:'2026-12-08' },
  { id:'r3', spotId:'s2', author:'Ananya K.', rating:5, text:'Valet was quick, wallet payment is super convenient.', date:'2026-12-15' },
  { id:'r4', spotId:'s4', author:'Vikram D.', rating:4, text:'Huge lot, always find a spot near office. Good monthly value.', date:'2026-12-10' },
];

export const available = (s: Spot) => Math.max(0, s.totalSlots - s.bookedSlots);
export const occupancy = (s: Spot) => s.totalSlots ? Math.round((s.bookedSlots / s.totalSlots) * 100) : 0;
export const bookingCost = (pricePerHour: number, hours: number) => Math.round(pricePerHour * hours);
export const refundFor = (amount: number, hoursBeforeStart: number) =>
  hoursBeforeStart >= 2 ? amount : hoursBeforeStart > 0 ? Math.round(amount * 0.5) : 0;

export function searchSpots(spots: Spot[], q: string, maxPrice: number, onlyAvailable: boolean, sort: string): Spot[] {
  const needle = q.trim().toLowerCase();
  let out = spots.filter(s =>
    (!needle || `${s.name} ${s.area} ${s.city} ${s.address}`.toLowerCase().includes(needle)) &&
    s.pricePerHour <= maxPrice && (!onlyAvailable || available(s) > 0));
  if (sort === 'price') out = [...out].sort((a,b)=>a.pricePerHour-b.pricePerHour);
  else if (sort === 'rating') out = [...out].sort((a,b)=>b.rating-a.rating);
  else if (sort === 'distance') out = [...out].sort((a,b)=>a.distanceKm-b.distanceKm);
  return out;
}

export function analytics(spots: Spot[], bookings: Booking[]) {
  const confirmed = bookings.filter(b=>b.status==='confirmed');
  return {
    totalSpots: spots.length,
    totalSlots: spots.reduce((a,s)=>a+s.totalSlots,0),
    occupied: spots.reduce((a,s)=>a+s.bookedSlots,0),
    occupancyPct: spots.length ? Math.round(spots.reduce((a,s)=>a+s.bookedSlots,0)/Math.max(1,spots.reduce((a,s)=>a+s.totalSlots,0))*100) : 0,
    bookings: confirmed.length,
    earnings: confirmed.reduce((a,b)=>a+b.amount,0),
    cancelled: bookings.filter(b=>b.status==='cancelled').length,
  };
}
export const uid = () => Math.random().toString(36).slice(2,9);
export const inr = (n:number) => '₹' + n.toLocaleString('en-IN');
