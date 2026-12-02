import { bookings, categories, guests, payments, rooms } from '../data/mockData';
import type { Booking, BookingStatus, Payment, PaymentMethod, Room, RoomStatus } from '../types';
import { nights } from '../lib/utils';

const overlaps = (a: string, b: string, c: string, d: string) => a < d && c < b;
const activeStatuses: BookingStatus[] = ['pending', 'confirmed', 'checked_in'];
const allowedTransitions: Record<BookingStatus, BookingStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['checked_in', 'cancelled', 'no_show'],
  checked_in: ['checked_out'],
  checked_out: [], cancelled: [], no_show: [],
};

export class HotelRuleError extends Error {
  constructor(message: string) { super(message); this.name = 'HotelRuleError'; }
}

export const hotelService = {
  getInitialData: async () => ({ bookings, rooms, categories, guests, payments }),
  isRoomAvailable(roomId: string, checkIn: string, checkOut: string, excludeId: string | undefined, state: Booking[]) {
    if (!checkIn || !checkOut || checkOut <= checkIn) return false;
    return !state.some(b => b.id !== excludeId && b.roomId === roomId && activeStatuses.includes(b.status) && overlaps(checkIn, checkOut, b.checkIn, b.checkOut));
  },
  calculateTotal(room: Room, checkIn: string, checkOut: string) {
    const count = nights(checkIn, checkOut);
    if (count < 1) throw new HotelRuleError('Check-out must be after check-in.');
    let subtotal=0; const cursor=new Date(`${checkIn}T00:00:00`); for(let i=0;i<count;i++){const day=`${cursor.getFullYear()}-${String(cursor.getMonth()+1).padStart(2,'0')}-${String(cursor.getDate()).padStart(2,'0')}`;const weekday=cursor.getDay();const inSeason=!!room.seasonalRate&&!!room.seasonStart&&!!room.seasonEnd&&day>=room.seasonStart&&day<room.seasonEnd;subtotal+=inSeason?(room.seasonalRate??room.rate):((weekday===0||weekday===6)&&room.weekendRate?room.weekendRate:room.rate);cursor.setDate(cursor.getDate()+1);} return subtotal;
  },
  createBooking(data: Omit<Booking, 'id' | 'reference' | 'statusHistory' | 'createdAt'>, state: Booking[]): Booking {
    if (data.checkOut <= data.checkIn) throw new HotelRuleError('Check-out must be after check-in.');
    if (!Number.isInteger(data.adults) || data.adults < 1 || data.children < 0) throw new HotelRuleError('Guest count is invalid.');
    if (data.total < 0 || data.paid < 0 || data.paid > data.total) throw new HotelRuleError('Booking amounts are invalid.');
    if (data.roomId && !hotelService.isRoomAvailable(data.roomId, data.checkIn, data.checkOut, undefined, state)) throw new HotelRuleError('This room is already booked for the selected dates.');
    const today = new Date().toISOString().slice(0, 10);
    return { ...data, id: `B${Date.now()}-${Math.random().toString(36).slice(2,7)}`, reference: `SF-${Math.floor(740000 + Math.random() * 900000)}`, createdAt: today, statusHistory: [{ status: data.status, at: today, note: 'Created by administrator' }] };
  },
  transition(booking: Booking, status: BookingStatus): Booking {
    if (!allowedTransitions[booking.status].includes(status)) throw new HotelRuleError(`Cannot change ${booking.status.replace('_', ' ')} to ${status.replace('_', ' ')}.`);
    const today = new Date().toISOString().slice(0, 10);
    return { ...booking, status, statusHistory: [...booking.statusHistory, { status, at: today, note: `Status changed to ${status.replace('_', ' ')}` }] };
  },
  addPayment(booking: Booking, amount: number, method: PaymentMethod): Payment {
    if (!Number.isFinite(amount) || amount <= 0) throw new HotelRuleError('Payment must be greater than zero.');
    if (amount > booking.total - booking.paid) throw new HotelRuleError('Payment cannot exceed the outstanding balance.');
    return { id: `P${Date.now()}`, bookingId: booking.id, amount, method, status: 'paid', date: new Date().toISOString().slice(0, 10), reference: `TXN-${Date.now()}` };
  },
  assertRoomStatusChange(current: RoomStatus, next: RoomStatus) {
    const allowed: Record<RoomStatus, RoomStatus[]> = {
      available: ['cleaning', 'maintenance', 'reserved'],
      occupied: [], reserved: ['available', 'cleaning', 'maintenance'],
      cleaning: ['available', 'maintenance'], maintenance: ['cleaning', 'available'],
    };
    if (current !== next && !allowed[current].includes(next)) throw new HotelRuleError(`Room cannot move from ${current} to ${next}.`);
  },
  hasBookingConflict(roomId: string, from: string, until: string, state: Booking[]) {
    return state.some(b => b.roomId === roomId && activeStatuses.includes(b.status) && overlaps(from, until, b.checkIn, b.checkOut));
  },
};
