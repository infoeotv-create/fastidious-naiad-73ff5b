import { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  BookOpen, 
  Video, 
  MessageCircle, 
  HeartHandshake, 
  Settings, 
  LogOut, 
  Menu, 
  X 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import PushNotifications from './PushNotifications';

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { title: 'Home', href: '/app', icon: LayoutDashboard },
    { title: 'Bible', href: '/app/bible', icon: BookOpen },
    { title: 'Videos', href: '/app/videos', icon: Video },
    { title: 'Chat', href: '/app/chat', icon: MessageCircle },
    { title: 'Prayer', href: '/app/prayer', icon: HeartHandshake },
  ];

  if (user?.role === 'admin') {
    navItems.push({ title: 'Admin', href: '/app/admin', icon: Settings });
  }

  return (
    <div className="flex flex-col h-full bg-stone-50 relative">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 h-16 bg-white border-b border-stone-200 z-20 px-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-emerald-700 flex items-center gap-2">
          <span className="text-2xl">✝</span> DMMI
        </h1>
        <div className="flex items-center gap-3">
          <PushNotifications />
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-stone-600">
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pt-16 pb-20">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="absolute bottom-0 left-0 right-0 h-20 bg-white border-t border-stone-200 z-20 px-2 pb-safe flex items-center justify-around">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              className={`flex flex-col items-center justify-center w-16 h-full gap-1 ${
                isActive ? 'text-emerald-600' : 'text-stone-400 hover:text-stone-600'
              }`}
            >
              <Icon size={24} className={isActive ? 'fill-emerald-50' : ''} />
              <span className="text-[10px] font-medium">{item.title}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Menu (Overlay) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute inset-0 top-16 bg-white z-30 p-4 flex flex-col"
          >
            <div className="flex items-center gap-3 px-4 py-4 mb-4 border-b border-stone-100">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xl">
                {user?.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-lg font-bold text-stone-900 truncate">{user?.name}</p>
                <p className="text-sm text-stone-500 truncate capitalize">{user?.role}</p>
              </div>
            </div>

            <nav className="space-y-2 flex-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-4 px-4 py-4 rounded-2xl ${
                      isActive 
                        ? 'bg-emerald-50 text-emerald-700 font-bold' 
                        : 'text-stone-600 font-medium'
                    }`}
                  >
                    <Icon size={24} />
                    <span className="text-lg">{item.title}</span>
                  </Link>
                );
              })}
            </nav>
            
            <div className="mt-auto pt-4 border-t border-stone-100 pb-safe">
              <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-3 px-4 py-4 text-red-600 bg-red-50 rounded-2xl font-bold text-lg"
              >
                <LogOut size={24} />
                Sign Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
