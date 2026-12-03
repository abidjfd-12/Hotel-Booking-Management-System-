import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Activity, CalendarDays, DoorOpen, Users, Wallet, BarChart3, Settings, LogOut, Bell, Search, Menu, ClipboardCheck, CalendarRange, ClipboardList, X, UserRound } from 'lucide-react';
import { useHotelStore } from '../../store/useHotelStore';
import { Toasts } from '../ui';
import { logout as apiLogout } from '../../services/auth';
import { AdminDataBridge } from './AdminDataBridge';
import { useNotificationsQuery, useBookingsQuery, useGuestsQuery, useRoomsQuery } from '../../services/queries';

const links = [
  { to: '/admin', label: 'Operations', icon: Activity, end: true },
  { to: '/admin/reservations', label: 'Reservations', icon: CalendarDays },
  { to: '/admin/availability', label: 'Availability', icon: CalendarRange },
  { to: '/admin/checkin', label: 'Front desk', icon: ClipboardCheck },
  { to: '/admin/rooms', label: 'Rooms', icon: DoorOpen },
  { to: '/admin/guests', label: 'Guests', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: Wallet },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/workflows', label: 'Workflows', icon: ClipboardList },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];
const grants: Record<string, string[]> = {
  'Super Admin': ['operations','reservations','availability','checkin','rooms','guests','payments','reports','settings','workflows'],
  Manager: ['operations','reservations','availability','checkin','rooms','guests','payments','reports','settings','workflows'],
  Receptionist: ['operations','reservations','availability','checkin','rooms','guests'],
  Accountant: ['operations','payments','reports'],
};

export function AdminShell() {
  const admin = useHotelStore(s => s.admin);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const location = useLocation();
  const nav = useNavigate();
  const canSearchOps = !!admin && admin.role !== 'Accountant';
  const searchEnabled = showSearch && canSearchOps && searchTerm.trim().length > 1;
  const bookingSearch = useBookingsQuery({ search: searchTerm, limit: 5 }, searchEnabled);
  const guestSearch = useGuestsQuery({ search: searchTerm, limit: 5 }, searchEnabled);
  const roomSearch = useRoomsQuery(searchEnabled);
  const notifications = useNotificationsQuery(!!admin && ['Super Admin','Manager','Receptionist'].includes(admin.role));
  const visibleLinks = links.filter(link => (grants[admin?.role || ''] || []).includes(link.to === '/admin' ? 'operations' : link.to.split('/').pop() || 'operations'));
  const toasts = useHotelStore(s => s.toasts);
  const remove = useHotelStore(s => s.removeToast);
  const currentPage = links.find(link => link.to === location.pathname)?.label || 'Hotel Operations';

  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.querySelector<HTMLElement>('a[href],button:not([disabled])')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setDrawerOpen(false); return; }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const items = Array.from(drawerRef.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled])'));
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = oldOverflow;
      previous?.focus();
    };
  }, [drawerOpen]);

  const viewAsGuest = async () => {
    useHotelStore.setState({ admin: null });
    setDrawerOpen(false);
    if (import.meta.env.VITE_DEMO_MODE !== 'true') await apiLogout();
    nav('/');
  };

  return <div className="min-h-screen overflow-x-clip bg-ivory text-ink">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col items-center border-r border-line bg-[#fbfbf7] py-5 lg:flex">
      <div className="mb-10 grid h-10 w-10 place-items-center rounded-xl bg-forest-800 font-display text-xl text-white">S</div>
      <nav aria-label="Admin navigation" className="flex flex-1 flex-col gap-2">
        {visibleLinks.map(link => <NavLink key={link.to} to={link.to} end={link.end} title={link.label} aria-label={link.label} className={({isActive}) => `relative grid h-11 w-11 place-items-center rounded-xl transition-colors ${isActive?'text-white':'text-muted hover:bg-forest-50 hover:text-forest-800'}`}>{({isActive})=><>{isActive&&<motion.span layoutId="admin-sidebar-active" className="absolute inset-0 rounded-xl bg-forest-800" transition={reduceMotion?{duration:0}:{type:'spring',stiffness:380,damping:32}}/>}<link.icon size={19} className="relative z-10"/></>}</NavLink>)}
      </nav>
      <button type="button" title="View as Guest" aria-label="View as Guest" onClick={viewAsGuest} className="mt-3 grid h-11 w-11 place-items-center rounded-xl text-muted hover:bg-forest-50 hover:text-forest-800"><LogOut size={19}/></button>
    </aside>

    <div className="lg:pl-[76px]">
      <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-3 border-b border-line/80 bg-[#fbfbf7]/95 px-3 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button ref={menuButtonRef} type="button" onClick={() => setDrawerOpen(v => !v)} aria-label={drawerOpen?'Close admin navigation':'Open admin navigation'} aria-expanded={drawerOpen} aria-controls="admin-mobile-drawer" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-forest-900 hover:bg-forest-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-600 lg:hidden">
            <span className="relative h-5 w-5"><motion.span className="absolute left-0 top-1 block h-0.5 w-5 bg-current" animate={drawerOpen?{y:7,rotate:45}:{y:0,rotate:0}} transition={{duration:reduceMotion?0:.2}}/><motion.span className="absolute left-0 top-2.5 block h-0.5 w-5 bg-current" animate={{opacity:drawerOpen?0:1}} transition={{duration:reduceMotion?0:.15}}/><motion.span className="absolute left-0 top-4 block h-0.5 w-5 bg-current" animate={drawerOpen?{y:-7,rotate:-45}:{y:0,rotate:0}} transition={{duration:reduceMotion?0:.2}}/></span>
          </button>
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-tight">{currentPage}</p>
            <p className="mt-1 hidden text-[10px] tracking-[.16em] text-muted sm:block">STAYFLOW · HOTEL OPERATIONS</p>
          </div>
        </div>
        <button type="button" onClick={() => setShowSearch(true)} className="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-xs text-muted hover:border-forest-300 lg:flex"><Search size={14}/> Search bookings, guests or rooms <kbd className="ml-3 rounded bg-sand px-1.5 py-0.5">⌘ K</kbd></button>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <div className="relative">
            <button type="button" aria-label="Notifications" aria-expanded={showNotifications} className="relative grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-sand" onClick={() => setShowNotifications(v => !v)}><Bell size={18}/>{(notifications.data?.data.length||0)>0&&<span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500"/>}</button>
            {showNotifications&&<div className="absolute right-0 top-12 z-50 w-[min(88vw,320px)] rounded-2xl border border-line bg-white p-4 shadow-xl"><div className="flex items-center justify-between"><b className="text-sm">Notifications</b><button type="button" className="min-h-11 px-2 text-xs text-muted" onClick={() => setShowNotifications(false)}>Close</button></div>{notifications.isLoading?<p className="mt-3 text-xs text-muted">Loading notifications…</p>:notifications.isError?<p className="mt-3 text-xs text-red-700">Unable to load notifications.</p>:!notifications.data?.data.length?<p className="mt-3 text-xs text-muted">No queued notifications.</p>:<div className="mt-3 max-h-72 space-y-3 overflow-y-auto">{notifications.data.data.map((n:any)=><div key={n.id} className="border-t border-line pt-3"><p className="text-xs font-semibold">{n.subject}</p><p className="mt-1 text-xs text-muted">{n.message}</p><p className="mt-1 text-[10px] text-muted">{n.channel} · {n.status}</p></div>)}</div>}</div>}
          </div>
          <div className="hidden text-right sm:block"><p className="text-xs font-bold">{admin?.name||'Demo Admin'}</p><p className="text-[10px] text-muted">{admin?.role||'Hotel Administrator'}</p></div>
          <div className="grid h-9 w-9 place-items-center rounded-full bg-forest-100 text-forest-800" aria-label="Administrator profile"><UserRound size={18}/></div>
          <button type="button" onClick={viewAsGuest} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-3 text-xs font-semibold text-forest-800 transition hover:scale-[1.02] hover:bg-forest-50 active:scale-[.97]" aria-label="View as Guest"><LogOut size={15}/><span className="hidden sm:inline">View as Guest</span></button>
        </div>
      </header>

      {showSearch&&<div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 p-4 pt-[12vh]" onClick={() => setShowSearch(false)}><section role="dialog" aria-modal="true" aria-label="Search hotel records" className="w-full max-w-xl rounded-2xl border border-line bg-white p-4 shadow-2xl" onClick={e => e.stopPropagation()}><div className="flex items-center gap-2"><Search size={17}/><input autoFocus value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search bookings, guests or rooms…" className="min-w-0 flex-1 bg-transparent p-2 text-sm outline-none"/><button type="button" onClick={() => setShowSearch(false)} className="min-h-11 rounded-lg px-2 text-xs text-muted">Close</button></div>{searchTerm.trim().length>1&&<div className="mt-3 max-h-[55vh] space-y-3 overflow-auto">{bookingSearch.data?.data.map(b=><button type="button" key={b.id} onClick={() => {setShowSearch(false);nav('/admin/reservations')}} className="block min-h-11 w-full rounded-lg p-2 text-left hover:bg-sand"><b className="text-xs">{b.reference}</b><p className="text-[11px] text-muted">Reservation · {b.status}</p></button>)}{guestSearch.data?.data.map(g=><button type="button" key={g.id} onClick={() => {setShowSearch(false);nav('/admin/guests')}} className="block min-h-11 w-full rounded-lg p-2 text-left hover:bg-sand"><b className="text-xs">{g.name}</b><p className="text-[11px] text-muted">Guest · {g.email}</p></button>)}{roomSearch.data?.data.map(r=><button type="button" key={r.id} onClick={() => {setShowSearch(false);nav('/admin/rooms')}} className="block min-h-11 w-full rounded-lg p-2 text-left hover:bg-sand"><b className="text-xs">Room {r.number}</b><p className="text-[11px] text-muted">Room · {r.status}</p></button>)}{bookingSearch.isLoading||guestSearch.isLoading||roomSearch.isLoading?<p className="p-2 text-xs text-muted">Searching…</p>:null}{!bookingSearch.data?.data.length&&!guestSearch.data?.data.length&&!roomSearch.data?.data.length&&!bookingSearch.isLoading&&!guestSearch.isLoading&&!roomSearch.isLoading?<p className="p-2 text-xs text-muted">No matching records.</p>:null}</div>}</section></div>}

      <main className="mx-auto max-w-[1600px] px-3 pb-8 pt-5 sm:px-6 sm:pt-7">
        <AnimatePresence mode="wait" initial={false}><motion.div key={location.pathname} initial={reduceMotion?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={reduceMotion?{opacity:1}:{opacity:0,y:-8}} transition={{duration:reduceMotion?0:.2}}><AdminDataBridge/><Outlet/></motion.div></AnimatePresence>
      </main>
    </div>

    <AnimatePresence>
      {drawerOpen&&<><motion.button type="button" aria-label="Close admin navigation backdrop" className="fixed inset-0 z-40 cursor-default bg-ink/35 backdrop-blur-[2px] lg:hidden" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduceMotion?0:.25}} onClick={() => setDrawerOpen(false)}/><motion.aside ref={drawerRef} id="admin-mobile-drawer" role="dialog" aria-modal="true" aria-label="Admin navigation" className="fixed inset-y-0 left-0 z-50 flex w-[min(86vw,340px)] flex-col overflow-y-auto bg-[#fbfbf7] p-5 shadow-2xl lg:hidden" initial={{x:'-100%'}} animate={{x:0}} exit={{x:'-100%'}} transition={{duration:reduceMotion?0:.25,ease:'easeOut'}}><div className="flex items-center justify-between border-b border-line pb-5"><div><p className="font-display text-2xl text-forest-900">stayflow<span className="text-forest-500">.</span></p><p className="mt-1 text-[10px] tracking-widest text-muted">ADMIN WORKSPACE</p></div><button type="button" aria-label="Close admin navigation" onClick={() => setDrawerOpen(false)} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-sand"><X size={20}/></button></div><nav aria-label="Mobile admin navigation" className="mt-5 flex flex-col gap-1">{visibleLinks.map((link,index)=><motion.div key={link.to} initial={reduceMotion?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:reduceMotion?0:index*.04}}><NavLink to={link.to} end={link.end} onClick={() => setDrawerOpen(false)} className={({isActive})=>`flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold ${isActive?'bg-forest-800 text-white':'text-muted hover:bg-forest-50 hover:text-forest-900'}`}><link.icon size={18}/>{link.label}</NavLink></motion.div>)}</nav><button type="button" onClick={viewAsGuest} className="mt-auto flex min-h-12 items-center gap-3 rounded-xl border-t border-line px-3 pt-4 text-sm font-semibold text-forest-800 hover:bg-forest-50"><LogOut size={18}/> View as Guest</button></motion.aside></>}
    </AnimatePresence>
    <Toasts items={toasts} onRemove={remove}/>
  </div>;
}
