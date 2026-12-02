export type RoomStatus='available'|'occupied'|'reserved'|'cleaning'|'maintenance';
export type BookingStatus='confirmed'|'checked_in'|'checked_out'|'pending'|'cancelled'|'no_show';
export type PaymentStatus='paid'|'partial'|'unpaid'|'refunded';
export type PaymentMethod='Cash'|'Card'|'Bank'|'JazzCash'|'Easypaisa';
export interface Amenity {id:string;name:string;icon:string}
export interface RoomCategory {id:string;name:string;description:string;baseRate:number;capacity:number;amenities:string[];image:string}
export interface Room {id:string;number:string;floor:number;categoryId:string;status:RoomStatus;rate:number;capacity:number;notes?:string;blockedUntil?:string;weekendRate?:number;seasonalRate?:number;seasonStart?:string;seasonEnd?:string}
export interface Guest {id:string;name:string;email:string;phone:string;country:string;vip:boolean;notes?:string;avatar:string;blacklisted?:boolean;idDocumentName?:string}
export interface Booking {id:string;reference:string;guestId:string;roomId:string|null;checkIn:string;checkOut:string;adults:number;children:number;status:BookingStatus;total:number;paid:number;source:'Direct'|'Walk-in'|'OTA'|'Corporate';createdAt:string;specialRequests?:string;groupId?:string;cancellationReason?:string;cancellationCharge?:number;statusHistory:{status:BookingStatus;at:string;note:string}[]}
export interface Payment {id:string;bookingId:string;amount:number;method:PaymentMethod;status:PaymentStatus;date:string;reference:string;relatedPaymentId?:string}
export interface ToastMessage {id:string;title:string;message?:string;type:'success'|'error'|'info'}
export interface AppUser {name:string;role:string}

export interface RoomBlock {id:string;roomId:string;startDate:string;endDate:string;reason:string}

export interface HotelSettings {hotelName:string;taxRate:number;checkInTime:string;checkOutTime:string;cancellationPolicy:string;notificationsEnabled:boolean}
