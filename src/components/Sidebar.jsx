import { NavLink } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { navItems } from '../data/navItems'
import { useDevice } from '../hooks/useDevice'
import { HARDWARE_CONNECTED } from '../config'

export default function Sidebar({ onNavigate }) {
  const { unreadCount, device } = useDevice()

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <ShieldCheck className="h-7 w-7 text-sky-400" />
        <div>
          <p className="text-sm font-semibold leading-tight">Smart Backpack</p>
          <p className="text-xs text-slate-400">Security Console</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sky-500/10 text-sky-400'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span className="flex-1">{label}</span>
            {to === '/notifications' && unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread alerts`}
                className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-semibold text-white"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1 border-t border-slate-800 px-5 py-4 text-xs">
        <p className="flex items-center gap-2 text-slate-400">
          <span
            className={`h-2 w-2 rounded-full ${
              device.alarmOn ? 'bg-red-500' : device.online ? 'bg-emerald-500' : 'bg-slate-500'
            }`}
          />
          {device.alarmOn ? 'Alarm sounding' : device.online ? 'Device online' : 'Device offline'}
        </p>
        <p className={HARDWARE_CONNECTED ? 'text-emerald-400' : 'text-amber-400'}>
          {HARDWARE_CONNECTED
            ? 'Live data from the ESP32'
            : 'Simulation mode: data is not from a real device'}
        </p>
      </div>
    </div>
  )
}
