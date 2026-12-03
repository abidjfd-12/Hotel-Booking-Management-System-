import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminShell } from './components/layout/AdminShell';
import { Login } from './pages/Login';
import { Operations } from './pages/Operations';
import { EnhancedGuestsPage, EnhancedPaymentsPage, EnhancedReportsPage, EnhancedReservationsPage, EnhancedRoomsPage, EnhancedSettingsPage, AvailabilityPage, CheckinPage } from './pages/Phase2Pages';
import { useHotelStore } from './store/useHotelStore';
import { QueryClientProvider } from '@tanstack/react-query';
import { QueryClient } from '@tanstack/react-query';
const queryClient = new QueryClient({defaultOptions:{queries:{staleTime:30000,retry:1},mutations:{retry:0}}});
import { AdvancedWorkflowsPage } from './pages/AdvancedWorkflows';
import { GuestHome, RoomDiscovery, RoomDetail, ReservationFlow, GuestStays, FindBooking, GuestAccount } from './pages/GuestPages';

const roleAccess:Record<string,string[]>={'Super Admin':['operations','reservations','availability','checkin','rooms','guests','payments','reports','settings','workflows'],'Manager':['operations','reservations','availability','checkin','rooms','guests','payments','reports','settings','workflows'],'Receptionist':['operations','reservations','availability','checkin','rooms','guests'],'Accountant':['operations','payments','reports']};
function RequirePermission({permission,children}:{permission:string;children:React.ReactNode}) { const admin=useHotelStore(s=>s.admin); return (roleAccess[admin?.role||'']||[]).includes(permission)?<>{children}</>:<Navigate to="/admin" replace/>; }
function Guard() {
  const admin = useHotelStore(s => s.admin);
  return admin && roleAccess[admin.role] ? <AdminShell /> : <Navigate to={admin?.role==='Guest'?'/guest/stays':'/admin/login'} replace />;
}
function AdminLoginRoute() {
  const admin = useHotelStore(s => s.admin);
  return import.meta.env.VITE_DEMO_MODE === 'true' && admin?.role === 'Super Admin'
    ? <Navigate to="/admin" replace />
    : <Login />;
}
export default function App() {
  return <QueryClientProvider client={queryClient}><BrowserRouter><Routes>
    <Route path="/" element={<GuestHome />} />
    <Route path="/rooms" element={<RoomDiscovery />} />
    <Route path="/rooms/:categoryId" element={<RoomDetail />} />
    <Route path="/reserve/:roomId" element={<ReservationFlow />} />
    <Route path="/guest/stays" element={<GuestStays />} />
    <Route path="/guest/account" element={<GuestAccount />} />
    <Route path="/guest/find" element={<FindBooking />} />
    <Route path="/admin/login" element={<AdminLoginRoute />} />
    <Route path="/admin" element={<Guard />}>
      <Route index element={<RequirePermission permission="operations"><Operations /></RequirePermission>} />
      <Route path="reservations" element={<RequirePermission permission="reservations"><EnhancedReservationsPage /></RequirePermission>} />
      <Route path="availability" element={<RequirePermission permission="availability"><AvailabilityPage /></RequirePermission>} />
      <Route path="checkin" element={<RequirePermission permission="checkin"><CheckinPage /></RequirePermission>} />
      <Route path="rooms" element={<RequirePermission permission="rooms"><EnhancedRoomsPage /></RequirePermission>} />
      <Route path="guests" element={<RequirePermission permission="guests"><EnhancedGuestsPage /></RequirePermission>} />
      <Route path="payments" element={<RequirePermission permission="payments"><EnhancedPaymentsPage /></RequirePermission>} />
      <Route path="reports" element={<RequirePermission permission="reports"><EnhancedReportsPage /></RequirePermission>} />
      <Route path="settings" element={<RequirePermission permission="settings"><EnhancedSettingsPage /></RequirePermission>} />
      <Route path="workflows" element={<RequirePermission permission="workflows"><AdvancedWorkflowsPage /></RequirePermission>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter></QueryClientProvider>;
}
