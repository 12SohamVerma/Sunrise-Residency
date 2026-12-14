'use client';

import { MeResponse } from '@societyos/shared';
import { motion } from 'framer-motion';
import { Building, LogOut, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { SceneImage } from '@/components/scene-image';
import { logoutAction } from '@/lib/actions/auth';
import { can, NAV_ITEMS } from '@/lib/nav';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient shadow-glow">
        <Building className="h-5 w-5 text-white" />
      </div>
      <p className="font-display text-2xl leading-none text-white">SocietyOS</p>
    </div>
  );
}

export function Sidebar({
  me,
  societyName,
  roleName,
  badges,
  onNavigate,
  onClose,
}: {
  me: MeResponse;
  societyName: string;
  roleName: string;
  /** Count shown next to a nav item, keyed by href. */
  badges?: Record<string, number>;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside className="relative flex h-full w-72 flex-col overflow-hidden bg-gradient-to-b from-navy-900 via-navy-900 to-navy-950 text-white">
      {/* ambient glow */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-blue-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />

      <div className="relative flex items-center justify-between px-6 pb-6 pt-7">
        <Logo />
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="relative flex-1 space-y-1 overflow-y-auto px-4">
        {NAV_ITEMS.filter((item) => can(me, item.permission)).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
                active ? 'text-white' : 'text-white/65 hover:bg-white/5 hover:text-white',
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600/90 to-violet-600/90 shadow-glow ring-1 ring-white/15"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className="relative h-[18px] w-[18px]" />
              <span className="relative flex-1">{item.label}</span>
              {badges?.[item.href] ? (
                <span className="relative flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-500 px-1.5 text-[11px] font-bold text-white shadow-glow">
                  {badges[item.href]}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="relative space-y-3 p-4">
        <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/10">
          <SceneImage scene="towerC" className="h-24" sizes="288px" />
          <div className="photo-scrim-bottom absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 p-3">
            <p className="truncate font-display text-2xl">{societyName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
          <Avatar name={me.fullName} size="sm" className="ring-white/20" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{me.fullName}</p>
            <p className="truncate text-[11px] text-white/55">{roleName}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Log out"
              aria-label="Log out"
              className="rounded-lg p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
