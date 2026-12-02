import { create } from 'zustand';
import { bookings as seedBookings, rooms as seedRooms, payments as seedPayments, guests, categories } from '../data/mockData';
import { hotelService } from '../services/hotelService';
import type { Booking, BookingStatus, Guest, Payment, PaymentMethod, Room, RoomCategory, RoomStatus, RoomBlock, HotelSettings, ToastMessage } from '../types';

interface HotelState {
  bookings: Booking[]; rooms: Room[]; payments: Payment[]; guestProfiles: Guest[]; roomCategories: RoomCategory[]; roomBlocks:RoomBlock[]; minimumStayNights:number; hotelSettings:HotelSettings; selectedRoomId: string | null; drawerOpen: boolean;
  filterFloor: number | 'all'; filterStatus: RoomStatus | 'all'; search: string; toasts: ToastMessage[];
  admin: { name: string; role: string } | null; rolePermissions:Record<string,string[]>;
  addGuest: (input: Omit<Guest,'id'|'vip'|'avatar'>) => Guest | null;
  createGuestBooking: (guestInput: Omit<Guest,'id'|'vip'|'avatar'>, bookingInput: Omit<Booking,'id'|'reference'|'statusHistory'|'createdAt'|'guestId'>) => Booking | null;
  addRoom: (input: { number: string; floor: number; categoryId: string }) => boolean;
  updateRoomDetails: (id:string, patch:Partial<Pick<Room,'rate'|'capacity'|'notes'|'categoryId'|'weekendRate'|'seasonalRate'|'seasonStart'|'seasonEnd'>>) => boolean; deleteRoom:(id:string)=>boolean; deleteRoomCategory:(id:string)=>boolean; moveBooking:(id:string,roomId:string,checkIn:string,checkOut:string)=>boolean;
  updateGuestProfile: (id:string, patch:Partial<Pick<Guest,'vip'|'blacklisted'|'notes'|'idDocumentName'>>) => boolean;
  addCharge:(id:string,amount:number,note:string)=>boolean; finalizeCheckout:(id:string,extras:number,taxRate:number,lateFee:number)=>boolean; cancelBooking: (id:string, reason:string, charge:number) => boolean; refundPayment: (paymentId:string, amount:number) => boolean;
  createGroupBooking: (inputs:Array<Omit<Booking,'id'|'reference'|'statusHistory'|'createdAt'>>) => Booking[] | null;
  addRoomCategory: (input:Omit<RoomCategory,'id'>) => boolean; blockDates:(roomId:string,startDate:string,endDate:string,reason:string)=>boolean; setMinimumStayNights:(n:number)=>void; updateRolePermissions:(role:string,permissions:string[])=>void; setAdminRole:(role:string)=>void; updateSettings:(patch:Partial<HotelSettings>)=>void; updateRoomCategory: (id:string,patch:Partial<Omit<RoomCategory,'id'>>) => boolean;
  createBooking: (b: Omit<Booking, 'id' | 'reference' | 'statusHistory' | 'createdAt'>) => Booking | null;
  updateBooking: (id: string, patch: Partial<Booking>) => boolean; extendStay: (id: string, newCheckOut: string) => void;
  changeStatus: (id: string, status: BookingStatus) => boolean; assignRoom: (id: string, roomId: string) => boolean;
  checkIn: (id: string) => boolean; checkOut: (id: string) => boolean; addPayment: (id: string, amount: number, method: PaymentMethod) => boolean;
  blockRoom: (id: string, until: string) => boolean; updateRoomStatus: (id: string, status: RoomStatus) => boolean;
  selectRoom: (id: string | null) => void; setDrawer: (v: boolean) => void; setFloor: (v: number | 'all') => void;
  setStatusFilter: (v: RoomStatus | 'all') => void; setSearch: (v: string) => void;
  toast: (t: Omit<ToastMessage, 'id'>) => void; removeToast: (id: string) => void; login: (email: string, password: string) => boolean; logout: () => void;
}

const STORAGE_KEY = 'stayflow-hotel-state-v1';
type PersistedHotelState = Pick<HotelState, 'bookings'|'rooms'|'payments'|'guestProfiles'|'roomCategories'|'roomBlocks'|'minimumStayNights'|'hotelSettings'|'rolePermissions'>;
const readPersistedState = (): Partial<PersistedHotelState> => {
  if (typeof window === 'undefined') return {};
  try { const raw = window.localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as Partial<PersistedHotelState> : {}; }
  catch { return {}; }
};
const savedState = readPersistedState();

export const useHotelStore = create<HotelState>((set, get) => ({
  bookings: savedState.bookings ?? [...seedBookings], rooms: savedState.rooms ?? [...seedRooms], payments: savedState.payments ?? [...seedPayments], guestProfiles:savedState.guestProfiles ?? [...guests], roomCategories:savedState.roomCategories ?? [...categories], roomBlocks:savedState.roomBlocks ?? [], minimumStayNights:savedState.minimumStayNights ?? 1, hotelSettings:savedState.hotelSettings ?? {hotelName:'Stayflow Grand Hotel',taxRate:16,checkInTime:'14:00',checkOutTime:'11:00',cancellationPolicy:'Free cancellation up to 48 hours before arrival.',notificationsEnabled:true}, selectedRoomId: null, drawerOpen: false,
  filterFloor: 'all', filterStatus: 'all', search: '', toasts: [], admin: null, rolePermissions:savedState.rolePermissions ?? {'Hotel Administrator':['operations','reservations','availability','checkin','rooms','guests','payments','reports','settings','workflows'],'Super Admin':['operations','reservations','availability','checkin','rooms','guests','payments','reports','settings','workflows'],'Hotel Manager':['operations','reservations','availability','checkin','rooms','guests','payments','reports','settings','workflows'],'Front Desk':['operations','reservations','availability','checkin','guests'],'Cashier':['operations','reservations','payments'],'Housekeeping':['operations','rooms']},
  addGuest: input => {
    const name=input.name.trim(), email=input.email.trim().toLowerCase(), phone=input.phone.trim();
    const existing=get().guestProfiles.find(g=>g.email.toLowerCase()===email||g.phone===phone);
    if(!name||!/^\S+@\S+\.\S+$/.test(email)||phone.length<7||(existing&&(existing.email.toLowerCase()!==email||existing.phone!==phone))){
      get().toast({title:'Guest details need attention',message:'Enter valid contact details. Email and phone must belong to the same existing guest.',type:'error'});return null;
    }
    if(existing)return existing;
    const guest:Guest={...input,id:`G-${Date.now()}`,name,email,phone,vip:false,avatar:`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=e8eee9&color=173f35`};
    set(st=>({guestProfiles:[guest,...st.guestProfiles]}));return guest;
  },
  createGuestBooking: (guestInput, bookingInput) => {
    const name=guestInput.name.trim(), email=guestInput.email.trim().toLowerCase(), phone=guestInput.phone.trim();
    if(!name||!/^\S+@\S+\.\S+$/.test(email)||phone.replace(/\D/g,'').length<7){get().toast({title:'Guest details need attention',message:'Enter a name, valid email and phone number.',type:'error'});return null;}
    const existing=get().guestProfiles.find(g=>g.email.toLowerCase()===email||g.phone===phone);
    if(existing&&(existing.email.toLowerCase()!==email||existing.phone!==phone)){get().toast({title:'Guest details need attention',message:'Email and phone must belong to the same existing guest.',type:'error'});return null;}
    const guest:Guest=existing??{...guestInput,id:`G-${Date.now()}`,name,email,phone,vip:false,avatar:`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=e8eee9&color=173f35`};
    try {
      if(!['pending','confirmed'].includes(bookingInput.status))throw new Error('New reservations must start as pending or confirmed.');
      if(bookingInput.checkOut<=bookingInput.checkIn)throw new Error('Check-out must be after check-in.');
      const nightsCount=Math.round((new Date(bookingInput.checkOut).getTime()-new Date(bookingInput.checkIn).getTime())/86400000);
      if(nightsCount<get().minimumStayNights)throw new Error(`Minimum stay is ${get().minimumStayNights} night(s).`);
      const room=get().rooms.find(r=>r.id===bookingInput.roomId);
      if(!room||room.capacity<bookingInput.adults+bookingInput.children||['maintenance','cleaning'].includes(room.status))throw new Error('Selected room is unavailable or cannot fit this party.');
      if(get().roomBlocks.some(x=>x.roomId===room.id&&bookingInput.checkIn<x.endDate&&x.startDate<bookingInput.checkOut))throw new Error('Room is blocked for part of these dates.');
      const booking=hotelService.createBooking({...bookingInput,guestId:guest.id},get().bookings);
      set(state=>({guestProfiles:existing?state.guestProfiles:[guest,...state.guestProfiles],bookings:[booking,...state.bookings],rooms:state.rooms.map(r=>r.id===room.id?{...r,status:'reserved'}:r)}));
      get().toast({title:'Reservation created',message:`${booking.reference} is ready.`,type:'success'});
      return booking;
    } catch(error) { get().toast({title:'Reservation not created',message:(error as Error).message,type:'error'});return null; }
  },
  addRoom: input => {
    const number = input.number.trim();
    if (!/^\d{3,4}$/.test(number) || get().rooms.some(r => r.number === number)) { get().toast({ title: 'Room not added', message: 'Use a unique 3–4 digit room number.', type: 'error' }); return false; }
    const category = get().roomCategories.find(c => c.id === input.categoryId);
    if (!category || !Number.isInteger(input.floor) || input.floor < 1 || input.floor > 99) { get().toast({ title: 'Invalid room details', type: 'error' }); return false; }
    const room: Room = { id: `R-${number}`, number, floor: input.floor, categoryId: category.id, status: 'available', rate: category.baseRate + Math.max(0, input.floor - 1) * 500, capacity: category.capacity };
    set(s => ({ rooms: [...s.rooms, room] })); get().toast({ title: 'Room added', message: `Room ${number} is now in inventory.`, type: 'success' }); return true;
  },
  deleteRoom: id=>{if(get().bookings.some(b=>b.roomId===id&&['pending','confirmed','checked_in'].includes(b.status))){get().toast({title:'Room cannot be deleted',message:'An active reservation is assigned to this room.',type:'error'});return false;}set(s=>({rooms:s.rooms.filter(r=>r.id!==id)}));get().toast({title:'Room removed',type:'success'});return true;},
  deleteRoomCategory: id=>{if(get().rooms.some(r=>r.categoryId===id)){get().toast({title:'Category is in use',message:'Move its rooms to another category first.',type:'error'});return false;}set(s=>({roomCategories:s.roomCategories.filter(c=>c.id!==id)}));return true;},
  moveBooking: (id,roomId,checkIn,checkOut)=>{const b=get().bookings.find(x=>x.id===id),room=get().rooms.find(x=>x.id===roomId);if(!b||!room||checkOut<=checkIn||!['pending','confirmed'].includes(b.status)){get().toast({title:'Move unavailable',type:'error'});return false;}if(Math.round((new Date(checkOut).getTime()-new Date(checkIn).getTime())/86400000)<get().minimumStayNights||room.capacity<b.adults+b.children||['cleaning','maintenance','occupied'].includes(room.status)||!hotelService.isRoomAvailable(roomId,checkIn,checkOut,id,get().bookings)||get().roomBlocks.some(x=>x.roomId===roomId&&checkIn<x.endDate&&x.startDate<checkOut)){get().toast({title:'Room or dates unavailable',message:'Check capacity, housekeeping status and overlapping reservations.',type:'error'});return false;}const oldRoom=b.roomId;const base=hotelService.calculateTotal(room,checkIn,checkOut);const newTotal=Math.max(b.paid,base+Math.round(base*get().hotelSettings.taxRate/100));set(s=>({bookings:s.bookings.map(x=>x.id===id?{...x,roomId,checkIn,checkOut,total:newTotal}:x),rooms:s.rooms.map(r=>r.id===roomId?{...r,status:'reserved'}:r.id===oldRoom&&r.status==='reserved'?{...r,status:s.bookings.some(other=>other.id!==id&&other.roomId===oldRoom&&['pending','confirmed','checked_in'].includes(other.status))?'reserved':'available'}:r)}));get().toast({title:'Reservation moved',type:'success'});return true;},
  updateRoomDetails: (id,patch) => { const room=get().rooms.find(r=>r.id===id); if(!room) return false; if(patch.rate!==undefined&&(!Number.isFinite(patch.rate)||patch.rate<0)) return false; if(patch.weekendRate!==undefined&&patch.weekendRate<0)return false; if(patch.seasonalRate!==undefined&&patch.seasonalRate<0)return false; if(patch.seasonStart&&patch.seasonEnd&&patch.seasonEnd<=patch.seasonStart)return false; if(patch.capacity!==undefined&&(!Number.isInteger(patch.capacity)||patch.capacity<1||patch.capacity>20)) return false; if(patch.categoryId&&!get().roomCategories.some(c=>c.id===patch.categoryId)) return false; set(s=>({rooms:s.rooms.map(r=>r.id===id?{...r,...patch}:r)})); get().toast({title:'Room details saved',type:'success'}); return true; },
  updateGuestProfile: (id,patch) => { if(!get().guestProfiles.some(g=>g.id===id)) return false; set(s=>({guestProfiles:s.guestProfiles.map(g=>g.id===id?{...g,...patch}:g)})); get().toast({title:'Guest profile updated',type:'success'}); return true; },
  addRoomCategory: input => { const name=input.name.trim(); if(!name||!Number.isFinite(input.baseRate)||input.baseRate<0||!Number.isInteger(input.capacity)||input.capacity<1||get().roomCategories.some(c=>c.name.toLowerCase()===name.toLowerCase())) {get().toast({title:'Category not saved',message:'Use a unique name, valid rate and capacity.',type:'error'});return false;} const category={...input,id:`cat-${Date.now()}`}; set(s=>({roomCategories:[...s.roomCategories,category]})); get().toast({title:'Room category created',type:'success'}); return true; },
  updateRoomCategory: (id,patch) => { const old=get().roomCategories.find(c=>c.id===id); if(!old)return false; if(patch.baseRate!==undefined&&patch.baseRate<0)return false; if(patch.capacity!==undefined&&patch.capacity<1)return false; set(s=>({roomCategories:s.roomCategories.map(c=>c.id===id?{...c,...patch}:c)})); return true; },
  createGroupBooking: inputs => { if(inputs.length<2){get().toast({title:'Group booking needs at least two rooms',type:'error'});return null;} try { let working=[...get().bookings]; const groupId=`GRP-${Date.now()}`; const created=inputs.map(input=>{if(!get().guestProfiles.some(g=>g.id===input.guestId))throw new Error('Choose a valid guest.');const selectedRoom=get().rooms.find(r=>r.id===input.roomId);if(!selectedRoom||selectedRoom.capacity<input.adults+input.children||['maintenance','cleaning'].includes(selectedRoom.status))throw new Error('A selected room is invalid or not ready.');const nightsCount=Math.round((new Date(input.checkOut).getTime()-new Date(input.checkIn).getTime())/86400000); if(nightsCount<get().minimumStayNights) throw new Error(`Minimum stay is ${get().minimumStayNights} night(s).`); if(input.roomId&&get().roomBlocks.some(x=>x.roomId===input.roomId&&input.checkIn<x.endDate&&x.startDate<input.checkOut)) throw new Error('A selected room is blocked for those dates.'); const b=hotelService.createBooking(input,working); const grouped={...b,groupId}; working=[grouped,...working]; return grouped;}); set(s=>({bookings:[...created,...s.bookings],rooms:s.rooms.map(r=>created.some(b=>b.roomId===r.id)?{...r,status:'reserved'}:r)})); get().toast({title:'Group reservation created',message:`${created.length} rooms · ${groupId}`,type:'success'}); return created; } catch(e){get().toast({title:'Group booking rejected',message:(e as Error).message,type:'error'});return null;} },
  addCharge:(id,amount,note)=>{const b=get().bookings.find(x=>x.id===id);if(!b||!['confirmed','checked_in'].includes(b.status)||!Number.isFinite(amount)||amount<=0||!note.trim()){get().toast({title:'Charge not applied',message:'Enter a valid positive charge and reason for an active reservation.',type:'error'});return false;}set(s=>({bookings:s.bookings.map(x=>x.id===id?{...x,total:x.total+amount,statusHistory:[...x.statusHistory,{status:x.status,at:new Date().toISOString(),note:`Charge added: ${note.trim()} · PKR ${amount}`}]}:x)}));get().toast({title:'Charge added to folio',type:'success'});return true;},
  finalizeCheckout:(id,extras,taxRate,lateFee)=>{const b=get().bookings.find(x=>x.id===id);if(!b||b.status!=='checked_in'||!Number.isFinite(extras)||extras<0||!Number.isFinite(lateFee)||lateFee<0||!Number.isFinite(taxRate)||taxRate<0||taxRate>100){get().toast({title:'Checkout invoice invalid',type:'error'});return false;}const tax=Math.round((extras+lateFee)*taxRate/100);const total=b.total+extras+lateFee+tax;set(s=>({bookings:s.bookings.map(x=>x.id===id?{...x,total,statusHistory:[...x.statusHistory,{status:'checked_in',at:new Date().toISOString(),note:`Final folio: extras ${extras}, late fee ${lateFee}, tax ${taxRate}% (${tax})`}]}:x)}));return get().checkOut(id);},
  cancelBooking: (id,reason,charge) => { const b=get().bookings.find(x=>x.id===id); if(!b||!reason.trim()||!Number.isFinite(charge)||charge<0||charge>b.paid){get().toast({title:'Cancellation rejected',message:'Provide a reason and a valid cancellation charge not exceeding the amount paid.',type:'error'});return false;} if(!['pending','confirmed'].includes(b.status)){get().toast({title:'Cancellation unavailable',message:'Only pending or confirmed reservations can be cancelled.',type:'error'});return false;} const now=new Date().toISOString(); const refund=b.paid-charge; const updated={...b,status:'cancelled' as const,cancellationReason:reason.trim(),cancellationCharge:charge,paid:charge,statusHistory:[...b.statusHistory,{status:'cancelled' as const,at:now,note:`Cancelled: ${reason.trim()}`} ]}; const refundRow:Payment|undefined=refund>0?{id:`P-${Date.now()}`,bookingId:id,amount:-refund,method:'Bank',status:'refunded',date:now.slice(0,10),reference:`REF-${Date.now()}`}:undefined; set(s=>({bookings:s.bookings.map(x=>x.id===id?updated:x),payments:refundRow?[refundRow,...s.payments]:s.payments,rooms:s.rooms.map(r=>r.id===b.roomId&&r.status==='reserved'?{...r,status:s.bookings.some(other=>other.id!==id&&other.roomId===b.roomId&&['pending','confirmed','checked_in'].includes(other.status))?'reserved':'available'}:r)})); get().toast({title:'Reservation cancelled',message:`Refund due: PKR ${refund.toLocaleString('en-PK')}`,type:'success'}); return true; },
  refundPayment: (paymentId,amount) => { const p=get().payments.find(x=>x.id===paymentId); const b=p&&get().bookings.find(x=>x.id===p.bookingId); if(!p||!b||p.status==='refunded'||!Number.isFinite(amount)||amount<=0||amount>Math.min(b.paid,p.amount)){get().toast({title:'Refund rejected',message:'Enter an amount within the refundable paid balance.',type:'error'});return false;} const alreadyRefunded=get().payments.filter(x=>x.status==='refunded'&&x.relatedPaymentId===p.id).reduce((sum,x)=>sum+Math.abs(x.amount),0); if(amount>p.amount-alreadyRefunded){get().toast({title:'Refund exceeds transaction balance',type:'error'});return false;} const refund:Payment={id:`P-${Date.now()}`,bookingId:b.id,amount:-amount,method:p.method,status:'refunded',date:new Date().toISOString().slice(0,10),reference:`REF-${Date.now()}`,relatedPaymentId:p.id}; set(s=>({payments:[refund,...s.payments],bookings:s.bookings.map(x=>x.id===b.id?{...x,paid:x.paid-amount}:x)})); get().toast({title:'Refund recorded',message:`${amount.toLocaleString('en-PK')} PKR refunded.`,type:'success'}); return true; },
  blockDates: (roomId,startDate,endDate,reason) => { const room=get().rooms.find(r=>r.id===roomId); if(!room||!startDate||!endDate||endDate<=startDate||!reason.trim()){get().toast({title:'Invalid room block',message:'Choose a room, valid date range and reason.',type:'error'});return false;} if(hotelService.hasBookingConflict(roomId,startDate,endDate,get().bookings)){get().toast({title:'Room block conflicts with a reservation',type:'error'});return false;} if(get().roomBlocks.some(b=>b.roomId===roomId&&startDate<b.endDate&&b.startDate<endDate)){get().toast({title:'Room already blocked',type:'error'});return false;} const block={id:`BLK-${Date.now()}`,roomId,startDate,endDate,reason:reason.trim()};set(s=>({roomBlocks:[...s.roomBlocks,block]}));get().toast({title:'Room dates blocked',message:`Room ${room.number} · ${startDate} to ${endDate}`,type:'success'});return true; },
  setMinimumStayNights:n=>{if(Number.isInteger(n)&&n>=1&&n<=30)set({minimumStayNights:n});},
  updateRolePermissions:(role,permissions)=>set(s=>({rolePermissions:{...s.rolePermissions,[role]:permissions}})),
  setAdminRole:role=>set(s=>({admin:s.admin?{...s.admin,role}:s.admin})),
  updateSettings:patch=>{const next={...get().hotelSettings,...patch};if(!next.hotelName.trim()||!Number.isFinite(next.taxRate)||next.taxRate<0||next.taxRate>100){get().toast({title:'Settings not saved',message:'Enter a hotel name and tax rate between 0 and 100.',type:'error'});return;}set({hotelSettings:next});get().toast({title:'Hotel settings saved',type:'success'});},
  createBooking: input => {
    try { if(!get().guestProfiles.some(g=>g.id===input.guestId)) throw new Error('Choose a valid guest.'); if(!['pending','confirmed'].includes(input.status)) throw new Error('New reservations must start as pending or confirmed.'); if(input.roomId){const selectedRoom=get().rooms.find(r=>r.id===input.roomId);if(!selectedRoom)throw new Error('Selected room does not exist.');if(selectedRoom.capacity<input.adults+input.children)throw new Error('Selected room capacity is too small.');if(['maintenance','cleaning'].includes(selectedRoom.status))throw new Error('Selected room is not ready for booking.');} const nightsCount=Math.round((new Date(input.checkOut).getTime()-new Date(input.checkIn).getTime())/86400000); if(nightsCount<get().minimumStayNights) throw new Error(`Minimum stay is ${get().minimumStayNights} night(s).`); if(input.roomId&&get().roomBlocks.some(b=>b.roomId===input.roomId&&input.checkIn<b.endDate&&b.startDate<input.checkOut)) throw new Error('Room is blocked for part of these dates.'); const booking = hotelService.createBooking(input, get().bookings); set(s => ({ bookings: [booking, ...s.bookings], rooms: s.rooms.map(r=>r.id===booking.roomId?{...r,status:'reserved'}:r) })); get().toast({ title: 'Reservation created', message: `${booking.reference} is ready.`, type: 'success' }); return booking; }
    catch (e) { get().toast({ title: 'Reservation not created', message: (e as Error).message, type: 'error' }); return null; }
  },
  updateBooking: (id, patch) => {
    const current = get().bookings.find(b => b.id === id); if (!current) return false;
    if (patch.id || patch.reference || patch.status || patch.statusHistory || patch.createdAt || patch.paid !== undefined || patch.total !== undefined || patch.guestId !== undefined) {
      get().toast({ title: 'Update rejected', message: 'Protected booking fields must use their dedicated actions.', type: 'error' }); return false;
    }
    const next = { ...current, ...patch };
    if(next.roomId){const target=get().rooms.find(r=>r.id===next.roomId);if(!target||target.capacity<next.adults+next.children||['maintenance','cleaning'].includes(target.status)){get().toast({title:'Room update rejected',message:'Room is missing, not ready or too small.',type:'error'});return false;}}
    if (Math.round((new Date(next.checkOut).getTime()-new Date(next.checkIn).getTime())/86400000)<get().minimumStayNights) { get().toast({title:'Minimum stay not met',message:`Minimum stay is ${get().minimumStayNights} night(s).`,type:'error'}); return false; }
    if (next.roomId && get().roomBlocks.some(b=>b.roomId===next.roomId&&next.checkIn<b.endDate&&b.startDate<next.checkOut)) { get().toast({title:'Room blocked',type:'error'}); return false; }
    if (next.checkOut <= next.checkIn) { get().toast({ title: 'Invalid dates', message: 'Check-out must be after check-in.', type: 'error' }); return false; }
    if (next.roomId && !hotelService.isRoomAvailable(next.roomId, next.checkIn, next.checkOut, id, get().bookings)) { get().toast({ title: 'Room unavailable', message: 'Another reservation overlaps these dates.', type: 'error' }); return false; }
    const datesChanged=next.checkIn!==current.checkIn||next.checkOut!==current.checkOut;
    if(datesChanged&&next.roomId){
      const room=get().rooms.find(r=>r.id===next.roomId);
      if(!room){get().toast({title:'Price update failed',message:'The assigned room could not be found.',type:'error'});return false;}
      try { const subtotal=hotelService.calculateTotal(room,next.checkIn,next.checkOut); const tax=Math.round(subtotal*get().hotelSettings.taxRate/100); next.total=Math.max(current.paid,subtotal+tax); }
      catch(error){get().toast({title:'Price update failed',message:(error as Error).message,type:'error'});return false;}
    }
    set(s => ({ bookings: s.bookings.map(b => b.id === id ? next : b) }));
    if(datesChanged)get().toast({title:'Stay dates updated',message:`New total: PKR ${next.total.toLocaleString('en-PK')} · Balance: PKR ${(next.total-next.paid).toLocaleString('en-PK')}`,type:'success'});
    return true;
  },
  extendStay: (id, newCheckOut) => {
    const b = get().bookings.find(x => x.id === id); if (!b || !b.roomId) return;
    if (newCheckOut <= b.checkOut) { get().toast({ title: 'Invalid extension', message: 'Choose a later check-out date.', type: 'error' }); return; }
    if (Math.round((new Date(newCheckOut).getTime()-new Date(b.checkIn).getTime())/86400000)<get().minimumStayNights || get().roomBlocks.some(x=>x.roomId===b.roomId&&b.checkIn<x.endDate&&x.startDate<newCheckOut) || !hotelService.isRoomAvailable(b.roomId, b.checkIn, newCheckOut, id, get().bookings)) { get().toast({ title: 'Room not available', message: 'Another reservation overlaps the requested extension.', type: 'error' }); return; }
    const room = get().rooms.find(r => r.id === b.roomId); const base = room ? hotelService.calculateTotal(room, b.checkIn, newCheckOut) : b.total; const newTotal = Math.max(b.paid, base + Math.round(base*get().hotelSettings.taxRate/100));
    set(s => ({ bookings: s.bookings.map(x => x.id === id ? { ...x, checkOut: newCheckOut, total: newTotal } : x) }));
    get().toast({ title: 'Stay extended', message: 'Booking total and balance recalculated.', type: 'success' });
  },
  changeStatus: (id, status) => {
    if (status === 'checked_in') return get().checkIn(id);
    if (status === 'checked_out') return get().checkOut(id);
    try { const booking = get().bookings.find(b => b.id === id); if (!booking) throw new Error('Reservation not found.'); const updated = hotelService.transition(booking, status); set(s => ({ bookings: s.bookings.map(b => b.id === id ? updated : b) })); get().toast({ title: 'Booking updated', message: `Status: ${status.replace('_', ' ')}.`, type: 'success' }); return true; }
    catch (e) { get().toast({ title: 'Action unavailable', message: (e as Error).message, type: 'error' }); return false; }
  },
  assignRoom: (id, roomId) => {
    const b = get().bookings.find(x => x.id === id); const target = get().rooms.find(r => r.id === roomId);
    if (!b || !target) { get().toast({ title: 'Assignment failed', message: 'Reservation or room was not found.', type: 'error' }); return false; }
    if (b.status === 'checked_in' || b.status === 'checked_out' || b.status === 'cancelled' || b.status === 'no_show') { get().toast({ title: 'Assignment unavailable', message: 'Only pending or confirmed reservations can be assigned.', type: 'error' }); return false; }
    if (target.status === 'maintenance' || target.status === 'cleaning' || target.status === 'occupied') { get().toast({ title: 'Room not assignable', message: 'Choose a room that is ready for guests.', type: 'error' }); return false; }
    if (target.capacity < b.adults + b.children) { get().toast({ title: 'Capacity exceeded', message: 'This room cannot accommodate the guest count.', type: 'error' }); return false; }
    if (get().roomBlocks.some(x=>x.roomId===roomId&&b.checkIn<x.endDate&&x.startDate<b.checkOut) || !hotelService.isRoomAvailable(roomId, b.checkIn, b.checkOut, id, get().bookings)) { get().toast({ title: 'Room unavailable', message: 'This room overlaps another reservation.', type: 'error' }); return false; }
    const previousRoomId = b.roomId;
    set(s => ({ bookings: s.bookings.map(x => x.id === id ? { ...x, roomId } : x), rooms: s.rooms.map(r => r.id === roomId ? { ...r, status: 'reserved' } : r.id === previousRoomId && r.status === 'reserved' && !s.bookings.some(other => other.id !== id && other.roomId === previousRoomId && ['pending', 'confirmed', 'checked_in'].includes(other.status)) ? { ...r, status: 'available' } : r) }));
    get().toast({ title: 'Room assigned', message: `Room ${target.number} assigned.`, type: 'success' }); return true;
  },
  checkIn: id => {
    const b = get().bookings.find(x => x.id === id); if (!b || !b.roomId) { get().toast({ title: 'Check-in unavailable', message: 'Assign a room before check-in.', type: 'error' }); return false; }
    const room = get().rooms.find(r => r.id === b.roomId); if (!room || !['reserved', 'available'].includes(room.status)) { get().toast({ title: 'Check-in unavailable', message: 'The assigned room is not ready.', type: 'error' }); return false; }
    try { const updated = hotelService.transition(b, 'checked_in'); set(s => ({ bookings: s.bookings.map(x => x.id === id ? updated : x), rooms: s.rooms.map(r => r.id === b.roomId ? { ...r, status: 'occupied' } : r) })); get().toast({ title: 'Guest checked in', message: `Room ${room.number} is now occupied.`, type: 'success' }); return true; }
    catch (e) { get().toast({ title: 'Check-in failed', message: (e as Error).message, type: 'error' }); return false; }
  },
  checkOut: id => {
    const b = get().bookings.find(x => x.id === id); if (!b || !b.roomId) return false;
    const room = get().rooms.find(r => r.id === b.roomId); if (!room || room.status !== 'occupied') { get().toast({ title: 'Check-out unavailable', message: 'The assigned room is not occupied.', type: 'error' }); return false; }
    try { const updated = hotelService.transition(b, 'checked_out'); set(s => ({ bookings: s.bookings.map(x => x.id === id ? updated : x), rooms: s.rooms.map(r => r.id === b.roomId ? { ...r, status: 'cleaning' } : r) })); get().toast({ title: 'Guest checked out', message: `Room ${room.number} moved to cleaning.`, type: 'success' }); return true; }
    catch (e) { get().toast({ title: 'Check-out failed', message: (e as Error).message, type: 'error' }); return false; }
  },
  addPayment: (id, amount, method) => {
    try { const b = get().bookings.find(x => x.id === id); if (!b) throw new Error('Reservation not found.'); const p = hotelService.addPayment(b, amount, method); set(s => ({ payments: [p, ...s.payments], bookings: s.bookings.map(x => x.id === id ? { ...x, paid: x.paid + amount } : x) })); get().toast({ title: 'Payment recorded', message: 'The balance has been recalculated.', type: 'success' }); return true; }
    catch (e) { get().toast({ title: 'Payment failed', message: (e as Error).message, type: 'error' }); return false; }
  },
  blockRoom: (id, until) => {
    const room = get().rooms.find(r => r.id === id); if (!room) return false;
    const today = new Date().toISOString().slice(0, 10);
    if (until < today) { get().toast({ title: 'Invalid block date', message: 'Choose today or a future date.', type: 'error' }); return false; }
    const exclusiveEnd = new Date(`${until}T00:00:00`); exclusiveEnd.setDate(exclusiveEnd.getDate() + 1); const end = exclusiveEnd.toISOString().slice(0, 10);
    if (hotelService.hasBookingConflict(id, today, end, get().bookings)) { get().toast({ title: 'Room has reservations', message: 'Cannot block a room during an active reservation.', type: 'error' }); return false; }
    if (room.status === 'occupied') { get().toast({ title: 'Room occupied', message: 'Check the guest out before blocking this room.', type: 'error' }); return false; }
    set(s => ({ rooms: s.rooms.map(r => r.id === id ? { ...r, status: 'maintenance', blockedUntil: until } : r) })); get().toast({ title: 'Room blocked', message: `Blocked through ${until}.`, type: 'success' }); return true;
  },
  updateRoomStatus: (id, status) => {
    const room = get().rooms.find(r => r.id === id); if (!room) return false;
    try { hotelService.assertRoomStatusChange(room.status, status); if (['available', 'cleaning', 'maintenance'].includes(status) && hotelService.hasBookingConflict(id, new Date().toISOString().slice(0, 10), '9999-12-31', get().bookings)) throw new Error('An active reservation is assigned to this room.');
      set(s => ({ rooms: s.rooms.map(r => r.id === id ? { ...r, status, blockedUntil: status === 'available' ? undefined : r.blockedUntil } : r) })); get().toast({ title: 'Room status updated', message: `Room marked ${status}.`, type: 'success' }); return true;
    } catch (e) { get().toast({ title: 'Room update rejected', message: (e as Error).message, type: 'error' }); return false; }
  },
  selectRoom: id => set({ selectedRoomId: id, drawerOpen: !!id }), setDrawer: v => set({ drawerOpen: v }), setFloor: v => set({ filterFloor: v }), setStatusFilter: v => set({ filterStatus: v }), setSearch: v => set({ search: v }),
  toast: t => { const id = `T${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; set(s => ({ toasts: [...s.toasts, { ...t, id }] })); window.setTimeout(() => get().removeToast(id), 3600); },
  removeToast: id => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
  login: (email, password) => { if (!/^\S+@\S+\.\S+$/.test(email) || password !== 'stayflow123') return false; set({ admin: { name: 'Alex Morgan', role: 'Hotel Administrator' } }); return true; },
  logout: () => set({ admin: null }),
}));
if (typeof window !== 'undefined') {
  useHotelStore.subscribe(state => {
    const snapshot:PersistedHotelState={bookings:state.bookings,rooms:state.rooms,payments:state.payments,guestProfiles:state.guestProfiles,roomCategories:state.roomCategories,roomBlocks:state.roomBlocks,minimumStayNights:state.minimumStayNights,hotelSettings:state.hotelSettings,rolePermissions:state.rolePermissions};
    try { window.localStorage.setItem(STORAGE_KEY,JSON.stringify(snapshot)); } catch { /* Browser storage may be disabled or full; keep the current session usable. */ }
  });
}
export const selectCategories = () => useHotelStore.getState().roomCategories; export const selectGuests = () => useHotelStore.getState().guestProfiles;
