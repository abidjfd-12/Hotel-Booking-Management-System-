export type Role = "Super Admin" | "Manager" | "Receptionist" | "Accountant" | "Guest";
export type BookingStatus = "Pending" | "Confirmed" | "Checked-in" | "Checked-out" | "Cancelled" | "No-show";
export type RoomStatus = "Ready" | "Occupied" | "Cleaning" | "Maintenance" | "Blocked";
export interface User { id:string; name:string; email:string; passwordHash:string; role:Role; guestId?:string; refreshTokenHash?:string; createdAt:string }
export interface RoomCategory { id:string; name:string; description:string; baseRate:number; capacity:number; amenities:string[] }
export interface Amenity { id:string; name:string; description?:string; active:boolean }
export interface Room { id:string; number:string; floor:number; categoryId:string; status:RoomStatus; capacity:number; notes?:string }
export interface Guest { id:string; name:string; email:string; phone:string; cnic?:string; country?:string; vip:boolean; blacklisted:boolean; documents:string[]; notes?:string; createdAt:string }
export interface Booking { id:string; reference:string; guestId:string; roomIds:string[]; checkIn:string; checkOut:string; adults:number; children:number; extraBeds?:number; status:BookingStatus; subtotal:number; extras:number; tax:number; discount:number; total:number; paid:number; source:string; promoCode?:string; groupId?:string; cancellationCharge?:number; createdAt:string; createdBy:string; history:{from:BookingStatus|null;to:BookingStatus;at:string;by:string;note?:string}[] }
export interface Payment { id:string; bookingId:string; amount:number; type:"advance"|"partial"|"full"|"deposit"|"refund"; method:"cash"|"card"|"bank"|"jazzcash"|"easypaisa"; status:"completed"|"refunded"|"pending"; reference:string; createdAt:string; createdBy:string; originalPaymentId?:string }
export interface PricingRule { id:string; categoryId:string; kind:"weekend"|"seasonal"|"extra-person"|"extra-bed"; amount:number; startDate?:string; endDate?:string; dayOfWeek?:number; active:boolean }
export interface ExtraService { id:string; name:string; price:number; active:boolean }
export interface PromoCode { id:string; code:string; percent?:number; amount?:number; validFrom:string; validTo:string; active:boolean }
export interface AuditLog { id:string; actorId:string; action:string; entity:string; entityId:string; details:unknown; at:string }
export interface Notification { id:string; recipient:string; channel:"in-app"|"email"|"sms"; subject:string; message:string; status:"queued"|"sent"|"failed"; createdAt:string }
export interface Settings { currency:string; taxRate:number; checkInTime:string; checkOutTime:string; cancellationHours:number; cancellationPercent:number; pendingTtlMinutes:number; earlyCheckInFee:number; lateCheckoutFee:number }
export interface Invoice { id:string; bookingId:string; number:string; issuedAt:string; currency:string; subtotal:number; tax:number; discount:number; total:number; paid:number; balance:number }
export interface DatabaseState { users:User[]; categories:RoomCategory[]; amenities:Amenity[]; rooms:Room[]; guests:Guest[]; bookings:Booking[]; payments:Payment[]; pricingRules:PricingRule[]; services:ExtraService[]; promos:PromoCode[]; audit:AuditLog[]; notifications:Notification[]; settings:Settings; invoices:Invoice[]; bookingExtras:{id:string;bookingId:string;serviceId:string;quantity:number;unitPrice:number;total:number;createdAt:string}[] }