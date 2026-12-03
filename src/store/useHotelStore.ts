import { create } from 'zustand';
import type { Booking, Guest, Payment, Room, RoomCategory, RoomBlock, RoomStatus, HotelSettings, ToastMessage } from '../types';

interface HotelState {
  bookings: Booking[];
  rooms: Room[];
  payments: Payment[];
  guestProfiles: Guest[];
  roomCategories: RoomCategory[];
  roomBlocks: RoomBlock[];
  minimumStayNights: number;
  hotelSettings: HotelSettings;
  selectedRoomId: string | null;
  drawerOpen: boolean;
  filterFloor: number | 'all';
  filterStatus: RoomStatus | 'all';
  search: string;
  toasts: ToastMessage[];
  admin: { name: string; role: string } | null;
  selectRoom: (id: string | null) => void;
  setDrawer: (open: boolean) => void;
  setFloor: (floor: number | 'all') => void;
  setStatusFilter: (status: RoomStatus | 'all') => void;
  setSearch: (value: string) => void;
  toast: (message: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  enterDemoAdmin: () => void;
}

export const useHotelStore = create<HotelState>((set) => ({
  // Business records are hydrated from authenticated API queries; no demo records are seeded in the browser.
  bookings: [],
  rooms: [],
  payments: [],
  guestProfiles: [],
  roomCategories: [],
  roomBlocks: [],
  minimumStayNights: 1,
  hotelSettings: {
    hotelName: 'Stayflow Hotel',
    taxRate: 16,
    checkInTime: '14:00',
    checkOutTime: '12:00',
    cancellationPolicy: 'Cancellations are subject to the hotel policy.',
    notificationsEnabled: true,
  },
  selectedRoomId: null,
  drawerOpen: false,
  filterFloor: 'all',
  filterStatus: 'all',
  search: '',
  toasts: [],
  admin: null,
  enterDemoAdmin: () => set({ admin: { name: 'Demo Admin', role: 'Super Admin' } }),
  selectRoom: (id) => set({ selectedRoomId: id }),
  setDrawer: (open) => set({ drawerOpen: open }),
  setFloor: (floor) => set({ filterFloor: floor }),
  setStatusFilter: (status) => set({ filterStatus: status }),
  setSearch: (value) => set({ search: value }),
  toast: (message) => set((state) => ({
    toasts: [...state.toasts, { ...message, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }],
  })),
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
}));
