import {useQuery} from '@tanstack/react-query';import {hotelApi} from './hotelApi';
export const hotelKeys={rooms:['hotel','rooms'],bookings:['hotel','bookings'],guests:['hotel','guests'],payments:['hotel','payments'],dashboard:['hotel','dashboard']};
export const useRoomsQuery=()=>useQuery({queryKey:hotelKeys.rooms,queryFn:({signal})=>hotelApi.rooms(signal)});
export const useBookingsQuery=()=>useQuery({queryKey:hotelKeys.bookings,queryFn:({signal})=>hotelApi.bookings(signal),refetchInterval:30000});
export const useGuestsQuery=()=>useQuery({queryKey:hotelKeys.guests,queryFn:({signal})=>hotelApi.guests(signal)});
export const usePaymentsQuery=()=>useQuery({queryKey:hotelKeys.payments,queryFn:({signal})=>hotelApi.payments(signal)});
export const useDashboardQuery=()=>useQuery({queryKey:hotelKeys.dashboard,queryFn:({signal})=>hotelApi.dashboard(signal),refetchInterval:15000});
