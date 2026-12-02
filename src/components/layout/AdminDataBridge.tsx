import { useEffect } from 'react';
import { useHotelStore } from '../../store/useHotelStore';
import { bookingStatus, type ApiBooking, type ApiBookingStatus } from '../../services/hotelApi';
import { useBookingsQuery, useCategoriesQuery, useGuestsQuery, usePaymentsQuery, useRoomsQuery, useSettingsQuery, useRoomBlocksQuery } from '../../services/queries';

const roomStatus=(s:string):'available'|'occupied'|'reserved'|'cleaning'|'maintenance'=>s==='Ready'?'available':s==='Occupied'?'occupied':s==='Cleaning'?'cleaning':s==='Blocked'?'maintenance':s==='Maintenance'?'maintenance':'available';
const paymentMethod=(s:string):'Cash'|'Card'|'Bank'|'JazzCash'|'Easypaisa'=>({cash:'Cash',card:'Card',bank:'Bank',jazzcash:'JazzCash',easypaisa:'Easypaisa'} as Record<string,'Cash'|'Card'|'Bank'|'JazzCash'|'Easypaisa'>)[s]||'Cash';
const mapBooking=(b:ApiBooking)=>({id:b.id,reference:b.reference,guestId:b.guestId,roomId:b.roomIds?.[0]||null,checkIn:b.checkIn,checkOut:b.checkOut,adults:b.adults,children:b.children,status:bookingStatus(b.status),total:b.total,paid:b.paid,source:(['Direct','Walk-in','OTA','Corporate'].includes(b.source)?b.source:'Direct') as 'Direct'|'Walk-in'|'OTA'|'Corporate',createdAt:b.createdAt,groupId:b.groupId,cancellationCharge:b.cancellationCharge,statusHistory:(b.history||[]).map(h=>({status:bookingStatus(h.to),at:h.at,note:h.note||''}))});

export function AdminDataBridge(){
 const admin=useHotelStore(s=>s.admin);
 const canOperate=!!admin&&admin.role!=='Accountant';
 const categories=useCategoriesQuery(canOperate);
 const rooms=useRoomsQuery(canOperate);
 const bookings=useBookingsQuery({limit:100},canOperate);
 const guests=useGuestsQuery({limit:100},canOperate);
 const payments=usePaymentsQuery({limit:100},!!admin&&['Super Admin','Manager','Accountant'].includes(admin.role));
 const roomBlocks=useRoomBlocksQuery(canOperate);
 const settings=useSettingsQuery(!!admin&&['Super Admin','Manager'].includes(admin.role));
 useEffect(()=>{if(admin)useHotelStore.setState({rooms:[],roomCategories:[],bookings:[],guestProfiles:[],payments:[],roomBlocks:[]});},[admin?.role]);

 useEffect(()=>{
  if(categories.data?.data){const existing=useHotelStore.getState().roomCategories;useHotelStore.setState({roomCategories:categories.data.data.map(c=>({...c,image:existing.find(x=>x.id===c.id)?.image||''}))});}
 },[categories.data]);
 useEffect(()=>{
  if(rooms.data?.data){const cats=useHotelStore.getState().roomCategories,active=bookings.data?.data||[];useHotelStore.setState({rooms:rooms.data.data.map(r=>{const assigned=active.filter(b=>b.roomIds?.includes(r.id)&&['Pending','Confirmed','Checked-in'].includes(b.status));const derivedStatus=r.status==='Ready'?(assigned.some(b=>b.status==='Checked-in')?'Occupied':assigned.length?'Reserved':'Available'):roomStatus(r.status);return{id:r.id,number:r.number,floor:r.floor,categoryId:r.categoryId,status:derivedStatus.toLowerCase() as 'available'|'occupied'|'reserved'|'cleaning'|'maintenance',rate:cats.find(c=>c.id===r.categoryId)?.baseRate||0,capacity:r.capacity,notes:r.notes};})});}
 },[rooms.data,categories.data,bookings.data]);
 useEffect(()=>{if(roomBlocks.data?.data)useHotelStore.setState({roomBlocks:roomBlocks.data.data.map(b=>({id:b.id,roomId:b.roomId,startDate:b.startDate,endDate:b.endDate,reason:b.reason}))});},[roomBlocks.data]);
 useEffect(()=>{if(bookings.data?.data)useHotelStore.setState({bookings:bookings.data.data.map(mapBooking)});},[bookings.data]);
 useEffect(()=>{if(guests.data?.data){const existing=useHotelStore.getState().guestProfiles;useHotelStore.setState({guestProfiles:guests.data.data.map(g=>({...g,country:g.country||'',avatar:existing.find(x=>x.id===g.id)?.avatar||'https://ui-avatars.com/api/?name='+encodeURIComponent(g.name)}))});}},[guests.data]);
 useEffect(()=>{if(payments.data?.data)useHotelStore.setState({payments:payments.data.data.map(p=>({id:p.id,bookingId:p.bookingId,amount:p.amount,method:paymentMethod(p.method),status:p.status==='refunded'?'refunded':p.status==='pending'?'partial':'paid',date:p.createdAt.slice(0,10),reference:p.reference}))});},[payments.data]);
 useEffect(()=>{if(settings.data){const s=settings.data as {hotelName?:string;taxRate?:number;checkInTime?:string;checkOutTime?:string;cancellationPolicy?:string;notificationsEnabled?:boolean;minimumStayNights?:number};useHotelStore.setState(state=>({hotelSettings:{...state.hotelSettings,hotelName:s.hotelName||state.hotelSettings.hotelName,taxRate:typeof s.taxRate==='number'?s.taxRate*100:state.hotelSettings.taxRate,checkInTime:s.checkInTime||state.hotelSettings.checkInTime,checkOutTime:s.checkOutTime||state.hotelSettings.checkOutTime,cancellationPolicy:s.cancellationPolicy||state.hotelSettings.cancellationPolicy,notificationsEnabled:s.notificationsEnabled??state.hotelSettings.notificationsEnabled},minimumStayNights:s.minimumStayNights??state.minimumStayNights}));}},[settings.data]);
 const failures=[categories,rooms,bookings,guests,payments,roomBlocks,settings].filter(q=>q.isError);
 return failures.length ? <div role="alert" className="mx-5 mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">Live hotel data could not be loaded from the backend. Some records may be unavailable. Refresh after checking the API connection.</div> : null;
}
