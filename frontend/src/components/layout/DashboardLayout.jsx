import {
  Activity,
  BarChart2,
  Bell,
  ClipboardList,
  FileText,
  GitBranch,
  Home,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { LogoMark } from '../common/LogoMark';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/complaints', label: 'Complaints', icon: FileText },
  { to: '/dashboard/ai-intelligence', label: 'AI Intelligence', icon: Sparkles },
  { to: '/dashboard/root-cause', label: 'Root Cause Analysis', icon: GitBranch },
  { to: '/dashboard/prevention', label: 'Prevention Center', icon: ShieldCheck },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart2 },
  { to: '/dashboard/reports', label: 'Reports', icon: ClipboardList },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [health, setHealth] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const refreshHealth = useCallback(async () => {
    try {
      const data = await api.health();
      setHealth(data);
    } catch {
      setHealth({
        status: 'setup_required',
        supabase: { configured: false, connected: false, schema_ready: false },
        gemini: { configured: false },
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) {
          setHealth({
            status: 'setup_required',
            supabase: { configured: false, connected: false, schema_ready: false },
            gemini: { configured: false },
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/dashboard/complaints?q=${encodeURIComponent(q)}` : '/dashboard/complaints');
    setSidebarOpen(false);
  }

  const isReady = health?.status === 'ready';

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#11131B] flex flex-col">
      {/* Dark Top Navigation Header matching reference */}
      <header className="sticky top-0 z-40 h-14 bg-[#11131B] border-b border-[#1E2230] text-white px-4 sm:px-6 flex items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="lg:hidden p-1.5 rounded-md text-[#CBD5E1] hover:text-white hover:bg-[#1E2230]"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark dark size={22} />
            <span className="text-[16px] font-bold tracking-tight">ResolveAI</span>
          </Link>
        </div>

        {/* Center Search Input */}
        <form onSubmit={handleSearchSubmit} className="hidden sm:block flex-1 max-w-md mx-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search complaints..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[#1C1F2B] border border-[#2B2F3E] text-sm text-white placeholder-[#94A3B8] focus:outline-none focus:border-[#7C7DF8]"
            />
          </div>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            to="/dashboard/settings"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1C1F2B] border border-[#2B2F3E] text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors"
            title="Inspect Supabase & Gemini Connection"
          >
            <span
              className={`w-2 h-2 rounded-full ${isReady ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'}`}
            />
            <span>{isReady ? 'Live Connected' : 'Setup Needed'}</span>
          </Link>

          <Link
            to="/submit"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#5252D4] hover:bg-[#4341C4] text-xs font-medium text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Submit</span>
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="p-2 rounded-md text-[#CBD5E1] hover:text-white hover:bg-[#1C1F2B] transition-colors relative"
              aria-label="System notifications"
            >
              <Bell className="w-4 h-4" />
              {!isReady && (
                <span className="w-2 h-2 rounded-full bg-[#8B8CF8] absolute top-1.5 right-1.5" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white text-[#11131B] border border-[#E5E7EB] rounded-lg p-4 shadow-lg z-50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    System Status
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#64748B] hover:text-[#11131B]"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F1F5F9]">
                    <span className="text-[#525866]">Supabase DB</span>
                    <span className="font-semibold">
                      {health?.supabase?.schema_ready ? 'Ready' : 'Action Needed'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F1F5F9]">
                    <span className="text-[#525866]">Gemini API</span>
                    <span className="font-semibold">
                      {health?.gemini?.configured ? health.gemini.model : 'Not Configured'}
                    </span>
                  </div>
                  <Link
                    to="/dashboard/settings"
                    onClick={() => setNotifOpen(false)}
                    className="block pt-1 font-semibold text-[#5252D4] hover:text-[#4341C4]"
                  >
                    Open Setup & Diagnostics →
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/dashboard/settings"
            className="w-8 h-8 rounded-full bg-[#F1F5F9] text-[#11131B] text-xs font-bold flex items-center justify-center"
            title="Operations Admin"
          >
            A
          </Link>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/30 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Light Grey Left Sidebar matching reference */}
        <aside
          className={`fixed lg:sticky top-14 left-0 z-30 h-[calc(100vh-3.5rem)] w-60 bg-[#F6F7FA] border-r border-[#E5E7EB] flex flex-col justify-between py-5 px-3 transition-transform duration-200 print:hidden ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-md text-[13.5px] transition-colors ${
                      isActive
                        ? 'bg-[#E8E8FC] text-[#4341C4] font-semibold'
                        : 'text-[#4B5563] font-medium hover:bg-[#ECEEF3] hover:text-[#11131B]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#5252D4]' : 'text-[#64748B]'
                        }`}
                        strokeWidth={isActive ? 2.2 : 1.8}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E5E7EB] space-y-1">
            <NavLink
              to="/dashboard/settings"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-[13.5px] transition-colors ${
                  isActive
                    ? 'bg-[#E8E8FC] text-[#4341C4] font-semibold'
                    : 'text-[#4B5563] font-medium hover:bg-[#ECEEF3] hover:text-[#11131B]'
                }`
              }
            >
              <Settings className="w-4 h-4 text-[#64748B]" strokeWidth={1.8} />
              <span>Settings</span>
            </NavLink>

            <Link
              to="/"
              className="flex items-center gap-3 px-3 py-2 rounded-md text-[13.5px] font-medium text-[#4B5563] hover:bg-[#ECEEF3] hover:text-[#11131B] transition-colors"
            >
              <Home className="w-4 h-4 text-[#64748B]" strokeWidth={1.8} />
              <span>Landing Page</span>
            </Link>

            <div className="px-3 pt-3">
              <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                <Activity className="w-3.5 h-3.5 text-[#5252D4]" />
                <span>{health?.gemini?.model || 'gemini-3.8-flash'}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 max-w-[1320px] w-full mx-auto">
          <Outlet context={{ health, refreshHealth }} />
        </main>
      </div>
    </div>
  );
}
