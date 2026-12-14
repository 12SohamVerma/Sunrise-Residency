import { MeResponse } from '@societyos/shared';
import {
  Bell,
  Building2,
  CalendarCheck,
  FileBarChart,
  LayoutDashboard,
  LucideIcon,
  Settings,
  UserRound,
  Users,
  Wrench,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/residents', label: 'Residents', icon: Users, permission: 'residents.read' },
  { href: '/flats', label: 'Flats', icon: Building2, permission: 'property.read' },
  { href: '/staff', label: 'Staff', icon: UserRound, permission: 'staff.read' },
  { href: '/attendance', label: 'Attendance', icon: CalendarCheck, permission: 'attendance.read' },
  { href: '/maintenance', label: 'Maintenance', icon: Wrench, permission: 'maintenance.read' },
  { href: '/notices', label: 'Notices', icon: Bell, permission: 'notices.read' },
  { href: '/reports', label: 'Reports', icon: FileBarChart, permission: 'reports.read' },
  { href: '/settings/society', label: 'Society Settings', icon: Settings, permission: 'societies.update' },
];

export function can(me: Pick<MeResponse, 'isPlatformAdmin' | 'permissions'>, permission?: string): boolean {
  if (!permission) return true;
  return me.isPlatformAdmin || me.permissions.includes(permission);
}
