import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, FilePlus, Search, History, BarChart3, 
  Settings, Users, LogOut, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['Employee', 'Administrator'] },
  { to: '/challan/new', icon: FilePlus, label: 'New Challan', roles: ['Employee', 'Administrator'] },
  { to: '/search', icon: Search, label: 'Customer Search', roles: ['Employee', 'Administrator'] },
  { to: '/history', icon: History, label: 'Challan History', roles: ['Employee', 'Administrator'] },
  { to: '/reports', icon: BarChart3, label: 'Reports', roles: ['Administrator'] },
  { to: '/users', icon: Users, label: 'User Management', roles: ['Administrator'] },
  { to: '/settings', icon: Settings, label: 'Settings', roles: ['Administrator'] },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const allowedItems = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className="w-60 bg-zinc-950 border-r border-zinc-800 flex flex-col h-full">
      {/* Brand */}
      <div className="p-5 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gold/10 border border-gold/30 flex items-center justify-center flex-shrink-0">
            <span className="text-gold text-sm font-bold font-playfair">FB</span>
          </div>
          <div>
            <div className="text-white text-sm font-bold font-playfair leading-tight">Furniture Boutique</div>
            <div className="text-zinc-500 text-xs">Management System</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {allowedItems.map(item => (
          <NavLink key={item.to} to={item.to}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active text-gold' : ''}`
            }>
            <item.icon className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1">{item.label}</span>
            <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100" />
          </NavLink>
        ))}
      </nav>

      {/* User info & logout */}
      <div className="p-3 border-t border-zinc-800">
        <div className="bg-zinc-900 rounded-lg p-3 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center">
              <span className="text-gold text-xs font-bold">
                {(user?.full_name || user?.username || '?').charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-xs font-medium truncate">{user?.full_name || user?.username}</div>
              <div className={`text-xs ${user?.role === 'Administrator' ? 'text-gold' : 'text-zinc-400'}`}>
                {user?.role}
              </div>
            </div>
          </div>
        </div>
        <button onClick={handleLogout}
          className="nav-item w-full text-red-400 hover:text-red-300 hover:bg-red-950/30">
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
