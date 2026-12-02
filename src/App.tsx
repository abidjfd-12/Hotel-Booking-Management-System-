import { BrowserRouter, Navigate, Route, Routes, Link } from 'react-router-dom';
import { AdminShell } from './components/layout/AdminShell';
import { Login } from './pages/Login';
import { Operations } from './pages/Operations';
import { EnhancedGuestsPage, EnhancedPaymentsPage, EnhancedReportsPage, EnhancedReservationsPage, EnhancedRoomsPage, EnhancedSettingsPage, AvailabilityPage, CheckinPage } from './pages/Phase2Pages';
import { useHotelStore } from './store/useHotelStore';
import { AdvancedWorkflowsPage } from './pages/AdvancedWorkflows';
import { GuestHome, RoomDiscovery, RoomDetail, ReservationFlow, GuestStays, FindBooking, GuestAccount } from './pages/GuestPages';

function RequirePermission({permission,children}:{permission:string;children:React.ReactNode}) { const admin=useHotelStore(s=>s.admin); const permissions=useHotelStore(s=>s.rolePermissions[admin?.role||'Hotel Administrator']); return permissions?.includes(permission)?<>{children}</>:<Navigate to="/admin" replace/>; }
function Guard() {
  const admin = useHotelStore(s => s.admin);
  return admin ? <AdminShell /> : <Navigate to="/admin/login" replace />;
}
export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<GuestHome />} />
    <Route path="/rooms" element={<RoomDiscovery />} />
    <Route path="/rooms/:categoryId" element={<RoomDetail />} />
    <Route path="/reserve/:roomId" element={<ReservationFlow />} />
    <Route path="/guest/stays" element={<GuestStays />} />
    <Route path="/guest/account" element={<GuestAccount />} />
    <Route path="/guest/find" element={<FindBooking />} />
    <Route path="/admin/login" element={<Login />} />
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
  </Routes></BrowserRouter>;
}
