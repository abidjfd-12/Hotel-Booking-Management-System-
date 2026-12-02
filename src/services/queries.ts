import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { hotelApi, type ApiBooking, type ApiBookingStatus, type ApiRoom, type Page } from './hotelApi';

export const hotelKeys = {
  categories:['hotel','categories'] as const, roomBlocks:['hotel','roomBlocks'] as const, pricingRules:['hotel','pricingRules'] as const, rooms:['hotel','rooms'] as const,
  bookings:['hotel','bookings'] as const, guests:['hotel','guests'] as const,
  payments:['hotel','payments'] as const, dashboard:['hotel','dashboard'] as const,
  settings:['hotel','settings'] as const, notifications:['hotel','notifications'] as const,
  guestBookings:['guest','bookings'] as const, guestProfile:['guest','profile'] as const,
  guestInvoices:['guest','invoices'] as const,
};
export const useCategoriesQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.categories,queryFn:({signal})=>hotelApi.categories(signal),enabled});
export const useRoomBlocksQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.roomBlocks,queryFn:({signal})=>hotelApi.roomBlocks(signal),enabled});
export function useCreateRoomBlockMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.createRoomBlock,onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.roomBlocks}),qc.invalidateQueries({queryKey:hotelKeys.rooms})])});}
export function useDeleteRoomBlockMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.deleteRoomBlock,onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.roomBlocks}),qc.invalidateQueries({queryKey:hotelKeys.rooms})])});}
export const useRoomsQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.rooms,queryFn:({signal})=>hotelApi.rooms(signal),enabled});
export const useBookingsQuery=(filters:{search?:string;status?:string;page?:number;limit?:number}={},enabled=true)=>useQuery({queryKey:[...hotelKeys.bookings,filters],queryFn:({signal})=>hotelApi.bookings(filters,signal),refetchInterval:30000,enabled});
export const useGuestsQuery=(filters:{search?:string;page?:number;limit?:number}={},enabled=true)=>useQuery({queryKey:[...hotelKeys.guests,filters],queryFn:({signal})=>hotelApi.guests(filters,signal),enabled});
export const usePaymentsQuery=(filters:{search?:string;page?:number;limit?:number}={},enabled=true)=>useQuery({queryKey:[...hotelKeys.payments,filters],queryFn:({signal})=>hotelApi.payments(filters,signal),enabled});
export const useDashboardQuery=()=>useQuery({queryKey:hotelKeys.dashboard,queryFn:({signal})=>hotelApi.dashboard(signal),refetchInterval:15000});
export const useSettingsQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.settings,queryFn:({signal})=>hotelApi.settings(signal),enabled});
export const useNotificationsQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.notifications,queryFn:({signal})=>hotelApi.notifications(signal),refetchInterval:30000,enabled});
export const useGuestBookingsQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.guestBookings,queryFn:({signal})=>hotelApi.guestBookings(signal),enabled,refetchInterval:30000});
export const useGuestProfileQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.guestProfile,queryFn:({signal})=>hotelApi.guestProfile(signal),enabled});
export const useGuestInvoicesQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.guestInvoices,queryFn:({signal})=>hotelApi.guestInvoices(signal),enabled});

function invalidateHotel(qc:ReturnType<typeof useQueryClient>){return Promise.all([
  qc.invalidateQueries({queryKey:hotelKeys.rooms}),qc.invalidateQueries({queryKey:hotelKeys.bookings}),
  qc.invalidateQueries({queryKey:hotelKeys.guests}),qc.invalidateQueries({queryKey:hotelKeys.payments}),
  qc.invalidateQueries({queryKey:hotelKeys.dashboard}),qc.invalidateQueries({queryKey:hotelKeys.notifications}),
]);}
type BookingAction={id:string;action:'confirm'|'cancel'|'checkIn'|'checkOut'|'noShow';reason?:string};
const nextStatus:Partial<Record<BookingAction['action'],ApiBookingStatus>>={confirm:'Confirmed',cancel:'Cancelled',checkIn:'Checked-in',checkOut:'Checked-out',noShow:'No-show'};
export function useBookingActionMutation(){
 const qc=useQueryClient();
 return useMutation<ApiBooking | Record<string, unknown>,Error,BookingAction,{snapshots:Array<[QueryKey,Page<ApiBooking>|undefined]>}>({
  mutationFn:({id,action,reason}:BookingAction)=>action==='confirm'?hotelApi.confirm(id):action==='cancel'?hotelApi.cancel(id,reason||'Cancelled by staff'):action==='checkIn'?hotelApi.checkIn(id):action==='checkOut'?hotelApi.checkOut(id):hotelApi.setBookingStatus(id,'No-show'),
  onMutate:async({id,action})=>{await qc.cancelQueries({queryKey:hotelKeys.bookings});const snapshots=qc.getQueriesData<Page<ApiBooking>>({queryKey:hotelKeys.bookings});const status=nextStatus[action];if(status)snapshots.forEach(([key,data])=>{if(data)qc.setQueryData(key,{...data,data:data.data.map(b=>b.id===id?{...b,status}:b)})});return{snapshots}},
  onError:(_error,_vars,ctx)=>ctx?.snapshots.forEach(([key,data])=>qc.setQueryData(key,data)),
  onSettled:()=>invalidateHotel(qc),
 });
}
export function useMoveBookingMutation(){
 const qc=useQueryClient();
 return useMutation<ApiBooking,Error,{id:string;roomIds:string[];checkIn?:string;checkOut?:string},{snapshots:Array<[QueryKey,Page<ApiBooking>|undefined]>}>({
  mutationFn:({id,roomIds,checkIn,checkOut}:{id:string;roomIds:string[];checkIn?:string;checkOut?:string})=>hotelApi.updateBooking(id,{roomIds,checkIn,checkOut}),
  onMutate:async({id,roomIds,checkIn,checkOut})=>{await qc.cancelQueries({queryKey:hotelKeys.bookings});const snapshots=qc.getQueriesData<Page<ApiBooking>>({queryKey:hotelKeys.bookings});snapshots.forEach(([key,data])=>{if(data)qc.setQueryData(key,{...data,data:data.data.map(b=>b.id===id?{...b,roomIds,checkIn:checkIn??b.checkIn,checkOut:checkOut??b.checkOut}:b)})});return{snapshots}},
  onError:(_e,_v,ctx)=>ctx?.snapshots.forEach(([key,data])=>qc.setQueryData(key,data)),
  onSettled:()=>invalidateHotel(qc),
 });
}
export function useCreateBookingMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.createBooking,onSuccess:()=>invalidateHotel(qc)});}
export function useWalkInMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.walkIn,onSuccess:()=>invalidateHotel(qc)});}
export function useCollectPaymentMutation(){const qc=useQueryClient();return useMutation<{payment:import('./hotelApi').ApiPayment;balance:number;paid:number},Error,{id:string;amount:number;type:'advance'|'partial'|'full'|'deposit';method:'cash'|'card'|'bank'|'jazzcash'|'easypaisa'},{snapshots:Array<[QueryKey,Page<ApiBooking>|undefined]>}>({mutationFn:({id,...body})=>hotelApi.collectPayment(id,body),onMutate:async({id,amount})=>{await qc.cancelQueries({queryKey:hotelKeys.bookings});const snapshots=qc.getQueriesData<Page<ApiBooking>>({queryKey:hotelKeys.bookings});snapshots.forEach(([key,data])=>{if(data)qc.setQueryData(key,{...data,data:data.data.map(b=>b.id===id?{...b,paid:b.paid+amount}:b)})});return{snapshots}},onError:(_e,_v,ctx)=>ctx?.snapshots.forEach(([key,data])=>qc.setQueryData(key,data)),onSettled:()=>invalidateHotel(qc)});}
export function useHousekeepingMutation(){const qc=useQueryClient();return useMutation<ApiRoom,Error,{id:string;status:'Ready'|'Cleaning'|'Maintenance'},{snapshots:Array<[QueryKey,Page<ApiRoom>|undefined]>}>({mutationFn:({id,status})=>hotelApi.housekeeping(id,status),onMutate:async({id,status})=>{await qc.cancelQueries({queryKey:hotelKeys.rooms});const snapshots=qc.getQueriesData<Page<ApiRoom>>({queryKey:hotelKeys.rooms});snapshots.forEach(([key,data])=>{if(data)qc.setQueryData(key,{...data,data:data.data.map(r=>r.id===id?{...r,status}:r)})});return{snapshots}},onError:(_e,_v,ctx)=>ctx?.snapshots.forEach(([key,data])=>qc.setQueryData(key,data)),onSettled:()=>invalidateHotel(qc)});}
export function useGuestCreateBookingMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.guestCreateBooking,onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.guestBookings}),qc.invalidateQueries({queryKey:hotelKeys.guestInvoices})])});}
export function useGuestUpdateBookingMutation(){const qc=useQueryClient();return useMutation<ApiBooking,Error,{id:string;body:{checkIn?:string;checkOut?:string;adults?:number;children?:number}},{snapshots:Array<[QueryKey,{data:ApiBooking[]}|undefined]>}>({mutationFn:({id,body})=>hotelApi.guestUpdateBooking(id,body),onMutate:async({id,body})=>{await qc.cancelQueries({queryKey:hotelKeys.guestBookings});const snapshots=qc.getQueriesData<{data:ApiBooking[]}>({queryKey:hotelKeys.guestBookings});snapshots.forEach(([key,data])=>{if(data)qc.setQueryData(key,{...data,data:data.data.map(b=>b.id===id?{...b,...body}:b)})});return{snapshots}},onError:(_e,_v,ctx)=>ctx?.snapshots.forEach(([key,data])=>qc.setQueryData(key,data)),onSettled:()=>qc.invalidateQueries({queryKey:hotelKeys.guestBookings})});}


export const usePricingRulesQuery=(enabled=true)=>useQuery({queryKey:hotelKeys.pricingRules,queryFn:({signal})=>hotelApi.pricingRules(signal),enabled});
export function useCreateCategoryMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.createCategory,onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.categories}),qc.invalidateQueries({queryKey:hotelKeys.rooms})])});}
export function useUpdateCategoryMutation(){const qc=useQueryClient();return useMutation({mutationFn:({id,body}:{id:string;body:Parameters<typeof hotelApi.updateCategory>[1]})=>hotelApi.updateCategory(id,body),onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.categories}),qc.invalidateQueries({queryKey:hotelKeys.rooms})])});}
export function useDeleteCategoryMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.deleteCategory,onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.categories}),qc.invalidateQueries({queryKey:hotelKeys.rooms})])});}
export function useCreatePricingRuleMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.createPricingRule,onSuccess:()=>qc.invalidateQueries({queryKey:hotelKeys.pricingRules})});}
export function useUpdatePricingRuleMutation(){const qc=useQueryClient();return useMutation({mutationFn:({id,body}:{id:string;body:Parameters<typeof hotelApi.updatePricingRule>[1]})=>hotelApi.updatePricingRule(id,body),onSuccess:()=>qc.invalidateQueries({queryKey:hotelKeys.pricingRules})});}
export function useDeletePricingRuleMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.deletePricingRule,onSuccess:()=>qc.invalidateQueries({queryKey:hotelKeys.pricingRules})});}
export function useRefundBookingMutation(){const qc=useQueryClient();return useMutation({mutationFn:({id,amount,method}:{id:string;amount:number;method:'cash'|'card'|'bank'|'jazzcash'|'easypaisa'})=>hotelApi.refundBooking(id,{amount,method}),onSuccess:()=>invalidateHotel(qc)});}
export const useInvoiceQuery=(id:string,enabled=true)=>useQuery({queryKey:['hotel','invoice',id],queryFn:({signal})=>hotelApi.invoice(id,signal),enabled});
export function useAddGuestDocumentMutation(){const qc=useQueryClient();return useMutation({mutationFn:({id,document}:{id:string;document:string})=>hotelApi.addGuestDocument(id,document),onSuccess:()=>qc.invalidateQueries({queryKey:hotelKeys.guests})});}
export const useReportQuery=(from:string,to:string,enabled=true)=>useQuery({queryKey:['hotel','report',from,to],queryFn:({signal})=>hotelApi.report(from,to,signal),enabled});
export function useCreateRoomMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.createRoom,onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.rooms}),qc.invalidateQueries({queryKey:hotelKeys.dashboard})])});}
export function useUpdateRoomMutation(){const qc=useQueryClient();return useMutation({mutationFn:({id,body}:{id:string;body:Parameters<typeof hotelApi.updateRoom>[1]})=>hotelApi.updateRoom(id,body),onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.rooms}),qc.invalidateQueries({queryKey:hotelKeys.dashboard})])});}
export function useCreateGuestMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.createGuest,onSuccess:()=>qc.invalidateQueries({queryKey:hotelKeys.guests})});}
export function useUpdateGuestMutation(){const qc=useQueryClient();return useMutation({mutationFn:({id,body}:{id:string;body:Parameters<typeof hotelApi.updateGuest>[1]})=>hotelApi.updateGuest(id,body),onSuccess:()=>qc.invalidateQueries({queryKey:hotelKeys.guests})});}
export function useUpdateSettingsMutation(){const qc=useQueryClient();return useMutation({mutationFn:hotelApi.updateSettings,onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:hotelKeys.settings}),qc.invalidateQueries({queryKey:hotelKeys.dashboard})])});}
export function useGuestCancelBookingMutation(){const qc=useQueryClient();return useMutation<ApiBooking,Error,{id:string;reason:string},{snapshots:Array<[QueryKey,{data:ApiBooking[]}|undefined]>}>({mutationFn:({id,reason})=>hotelApi.guestCancelBooking(id,reason),onMutate:async({id})=>{await qc.cancelQueries({queryKey:hotelKeys.guestBookings});const snapshots=qc.getQueriesData<{data:ApiBooking[]}>({queryKey:hotelKeys.guestBookings});snapshots.forEach(([key,data])=>{if(data)qc.setQueryData(key,{...data,data:data.data.map(b=>b.id===id?{...b,status:'Cancelled' as ApiBookingStatus}:b)})});return{snapshots}},onError:(_e,_v,ctx)=>ctx?.snapshots.forEach(([key,data])=>qc.setQueryData(key,data)),onSettled:()=>qc.invalidateQueries({queryKey:hotelKeys.guestBookings})});}
