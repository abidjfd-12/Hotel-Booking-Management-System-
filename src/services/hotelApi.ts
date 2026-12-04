import { api, apiBlob } from './apiClient';

export interface Page<T> { data: T[]; pagination?: { page: number; limit: number; total: number; pages: number } }
export type ApiBookingStatus = 'Pending' | 'Confirmed' | 'Checked-in' | 'Checked-out' | 'Cancelled' | 'No-show';
export interface ApiBooking {
  id: string; reference: string; guestId: string; roomIds: string[]; checkIn: string; checkOut: string;
  adults: number; children: number; extraBeds?: number; status: ApiBookingStatus; subtotal: number;
  extras: number; tax: number; discount: number; total: number; paid: number; source: string;
  promoCode?: string; groupId?: string; cancellationCharge?: number; createdAt: string;
  history: { from: ApiBookingStatus | null; to: ApiBookingStatus; at: string; by: string; note?: string }[];
}
export interface ApiRoom { id:string; number:string; floor:number; categoryId:string; status:'Ready'|'Occupied'|'Cleaning'|'Maintenance'|'Blocked'; capacity:number; notes?:string }
export interface ApiCategory { id:string; name:string; description:string; baseRate:number; capacity:number; amenities:string[] }
export interface ApiGuest { id:string; name:string; email:string; phone:string; country?:string; vip:boolean; blacklisted:boolean; notes?:string; documents:string[]; createdAt:string }
export interface ApiPricingRule {id:string;categoryId:string;kind:'weekend'|'seasonal'|'extra-person'|'extra-bed';amount:number;startDate?:string;endDate?:string;dayOfWeek?:number;active:boolean}
export interface ApiRoomBlock { id:string; roomId:string; startDate:string; endDate:string; reason:string; createdAt:string; createdBy:string }
export interface ApiPayment { id:string; bookingId:string; amount:number; type:string; method:'cash'|'card'|'bank'|'jazzcash'|'easypaisa'; status:string; reference:string; createdAt:string }

const qs = (v:Record<string,string|number|undefined>) => new URLSearchParams(Object.entries(v).filter(([,x])=>x!==undefined).map(([k,x])=>[k,String(x)])).toString();
const idPath = (id:string) => encodeURIComponent(id);
export const hotelApi = {
  availability:(v:{checkIn:string;checkOut:string;guests?:number;categoryId?:string},signal?:AbortSignal)=>api<{data:(ApiRoom&{category:ApiCategory})[]}>(`/availability?${qs(v)}`,{signal}),
  availabilityCalendar:(v:{from:string;to:string;guests?:number;categoryId?:string},signal?:AbortSignal)=>api<{data:{date:string;rooms:ApiRoom[]}[]}>(`/availability/calendar?${qs(v)}`,{signal}),
  categories:(signal?:AbortSignal)=>api<Page<ApiCategory>>('/room-categories',{signal}),
  roomBlocks:(signal?:AbortSignal)=>api<{data:ApiRoomBlock[]}>('/room-blocks',{signal}),
  createRoomBlock:(body:{roomId:string;startDate:string;endDate:string;reason:string})=>api<ApiRoomBlock>('/room-blocks',{method:'POST',body:JSON.stringify(body),retry:false}),
  deleteRoomBlock:(id:string)=>api<void>(`/room-blocks/${idPath(id)}`,{method:'DELETE',retry:false}),
  rooms:(signal?:AbortSignal)=>api<Page<ApiRoom>>('/rooms?limit=100',{signal}),
  bookings:(v:{search?:string;status?:string;page?:number;limit?:number}={},signal?:AbortSignal)=>api<Page<ApiBooking>>(`/bookings?${qs(v)}`,{signal}),
  guests:(v:{search?:string;page?:number;limit?:number}={},signal?:AbortSignal)=>api<Page<ApiGuest>>(`/guests?${qs(v)}`,{signal}),
  payments:(v:{search?:string;page?:number;limit?:number}={},signal?:AbortSignal)=>api<Page<ApiPayment>>(`/payments?${qs(v)}`,{signal}),
  dashboard:(signal?:AbortSignal)=>api<Record<string,unknown>>('/dashboard',{signal}),
  settings:(signal?:AbortSignal)=>api<Record<string,unknown>>('/settings',{signal}),
  report:(from:string,to:string,signal?:AbortSignal)=>api<Record<string,unknown>>(`/reports/summary?${qs({from,to})}`,{signal}),
  createBooking:(body:{guestId:string;roomId?:string;roomIds?:string[];checkIn:string;checkOut:string;adults:number;children?:number;source?:string;promoCode?:string})=>api<ApiBooking>('/bookings',{method:'POST',body:JSON.stringify(body),retry:false}),
  updateBooking:(id:string,body:Partial<Pick<ApiBooking,'checkIn'|'checkOut'|'adults'|'children'>>&{roomIds?:string[]})=>api<ApiBooking>(`/bookings/${idPath(id)}`,{method:'PATCH',body:JSON.stringify(body),retry:false}),
  confirm:(id:string)=>api<ApiBooking>(`/bookings/${idPath(id)}/confirm`,{method:'POST',retry:false}),
  cancel:(id:string,reason:string)=>api<ApiBooking>(`/bookings/${idPath(id)}/cancel`,{method:'POST',body:JSON.stringify({reason}),retry:false}),
  setBookingStatus:(id:string,status:'Confirmed'|'Cancelled'|'No-show',note?:string)=>api<ApiBooking>(`/bookings/${idPath(id)}/status`,{method:'PATCH',body:JSON.stringify({status,note}),retry:false}),
  checkIn:(id:string,earlyCheckIn=false)=>api<ApiBooking>(`/bookings/${idPath(id)}/check-in`,{method:'POST',body:JSON.stringify({earlyCheckIn}),retry:false}),
  checkOut:(id:string,lateCheckout=false)=>api<Record<string,unknown>>(`/bookings/${idPath(id)}/check-out`,{method:'POST',body:JSON.stringify({lateCheckout}),retry:false}),
  walkIn:(body:{guestId:string;roomId:string;checkIn:string;checkOut:string;adults:number;children?:number;earlyCheckIn?:boolean})=>api<ApiBooking>('/check-in/walk-in',{method:'POST',body:JSON.stringify(body),retry:false}),
  collectPayment:(id:string,body:{amount:number;type:'advance'|'partial'|'full'|'deposit';method:ApiPayment['method']})=>api<{payment:ApiPayment;balance:number;paid:number}>(`/bookings/${idPath(id)}/payments`,{method:'POST',body:JSON.stringify(body),retry:false}),
  housekeeping:(id:string,status:'Ready'|'Cleaning'|'Maintenance')=>api<ApiRoom>(`/rooms/${idPath(id)}/housekeeping`,{method:'PATCH',body:JSON.stringify({status}),retry:false}),
  notifications:(signal?:AbortSignal)=>api<{data:any[]}>('/notifications',{signal}),
  queueNotification:(body:{recipient:string;channel:'in-app'|'email'|'sms';subject:string;message:string})=>api<any>('/notifications',{method:'POST',body:JSON.stringify(body),retry:false}),
  guestSignup:(body:{name:string;email:string;password:string;phone:string;cnic?:string})=>api<{accessToken:string;refreshToken:string;user:{id:string;name:string;email:string;role:string}}>('/auth/signup',{method:'POST',body:JSON.stringify(body),retry:false}),
  guestBookings:(signal?:AbortSignal)=>api<{data:ApiBooking[]}>('/guest/bookings',{signal}),
  guestProfile:(signal?:AbortSignal)=>api<ApiGuest>('/guest/profile',{signal}),
  guestCreateBooking:(body:{roomId:string;checkIn:string;checkOut:string;adults:number;children?:number;promoCode?:string})=>api<ApiBooking>('/guest/bookings',{method:'POST',body:JSON.stringify(body),retry:false}),
  guestUpdateBooking:(id:string,body:{checkIn?:string;checkOut?:string;adults?:number;children?:number})=>api<ApiBooking>(`/guest/bookings/${idPath(id)}`,{method:'PATCH',body:JSON.stringify(body),retry:false}),
  guestCancelBooking:(id:string,reason:string)=>api<ApiBooking>(`/guest/bookings/${idPath(id)}/cancel`,{method:'POST',body:JSON.stringify({reason}),retry:false}),
  guestInvoices:(signal?:AbortSignal)=>api<{data:Record<string,unknown>[]}>('/guest/invoices',{signal}),
  createRoom:(body:{number:string;floor:number;categoryId:string;status?:ApiRoom['status'];capacity:number;notes?:string})=>api<ApiRoom>('/rooms',{method:'POST',body:JSON.stringify(body),retry:false}),
  updateRoom:(id:string,body:{number?:string;floor?:number;categoryId?:string;status?:ApiRoom['status'];capacity?:number;notes?:string})=>api<ApiRoom>(`/rooms/${idPath(id)}`,{method:'PATCH',body:JSON.stringify(body),retry:false}),
  createGuest:(body:{name:string;email:string;phone:string;cnic?:string;country?:string;vip?:boolean;notes?:string})=>api<ApiGuest>('/guests',{method:'POST',body:JSON.stringify(body),retry:false}),
  updateGuest:(id:string,body:{name?:string;email?:string;phone?:string;cnic?:string;country?:string;vip?:boolean;blacklisted?:boolean;notes?:string})=>api<ApiGuest>(`/guests/${idPath(id)}`,{method:'PATCH',body:JSON.stringify(body),retry:false}),
  updateSettings:(body:{hotelName?:string;currency?:string;taxRate?:number;checkInTime?:string;checkOutTime?:string;cancellationHours?:number;cancellationPercent?:number;cancellationPolicy?:string;minimumStayNights?:number;notificationsEnabled?:boolean;pendingTtlMinutes?:number;earlyCheckInFee?:number;lateCheckoutFee?:number})=>api<Record<string,unknown>>('/settings',{method:'PATCH',body:JSON.stringify(body),retry:false}),
  reportCsv:(from:string,to:string)=>apiBlob(`/reports/export.csv?${qs({from,to})}`),

  createCategory:(body:{name:string;description:string;baseRate:number;capacity:number;amenities:string[]})=>api<ApiCategory>('/room-categories',{method:'POST',body:JSON.stringify(body),retry:false}),
  updateCategory:(id:string,body:Partial<Pick<ApiCategory,'name'|'description'|'baseRate'|'capacity'|'amenities'>>)=>api<ApiCategory>(`/room-categories/${idPath(id)}`,{method:'PATCH',body:JSON.stringify(body),retry:false}),
  deleteCategory:(id:string)=>api<void>(`/room-categories/${idPath(id)}`,{method:'DELETE',retry:false}),
  pricingRules:(signal?:AbortSignal)=>api<Page<ApiPricingRule>>('/pricing-rules',{signal}),
  createPricingRule:(body:{categoryId:string;kind:ApiPricingRule['kind'];amount:number;startDate?:string;endDate?:string;dayOfWeek?:number;active?:boolean})=>api<ApiPricingRule>('/pricing-rules',{method:'POST',body:JSON.stringify(body),retry:false}),
  updatePricingRule:(id:string,body:Partial<Omit<ApiPricingRule,'id'|'categoryId'>>)=>api<ApiPricingRule>(`/pricing-rules/${idPath(id)}`,{method:'PATCH',body:JSON.stringify(body),retry:false}),
  deletePricingRule:(id:string)=>api<void>(`/pricing-rules/${idPath(id)}`,{method:'DELETE',retry:false}),
  refundBooking:(id:string,body:{amount:number;method:ApiPayment['method']})=>api<{payment:ApiPayment;balance:number;paid:number}>(`/bookings/${idPath(id)}/refunds`,{method:'POST',body:JSON.stringify(body),retry:false}),
  invoice:(id:string,signal?:AbortSignal)=>api<Record<string,unknown>>(`/bookings/${idPath(id)}/invoice`,{signal}),
  addGuestDocument:(id:string,document:string)=>api<ApiGuest>(`/guests/${idPath(id)}/documents`,{method:'POST',body:JSON.stringify({document}),retry:false}),

};
export const bookingStatus=(s:ApiBookingStatus)=>({'Pending':'pending','Confirmed':'confirmed','Checked-in':'checked_in','Checked-out':'checked_out','Cancelled':'cancelled','No-show':'no_show'} as const)[s];
