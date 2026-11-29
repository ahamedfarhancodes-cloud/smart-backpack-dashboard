import {
  LayoutDashboard,
  Activity,
  TrendingUp,
  History,
  Bell,
  MapPin,
  Settings,
  LifeBuoy,
} from 'lucide-react'

export const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/monitoring', label: 'Live Monitoring', icon: Activity },
  { to: '/analytics', label: 'Analytics', icon: TrendingUp },
  { to: '/history', label: 'Event History', icon: History },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/location', label: 'Location', icon: MapPin },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help', icon: LifeBuoy },
]