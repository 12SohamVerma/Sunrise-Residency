'use client';

import { MeResponse } from '@societyos/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, Check, ChevronDown, Menu, Search } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/avatar';
import { Sidebar } from '@/components/sidebar';
import { VoiceAssistant } from '@/components/voice-assistant';
import { selectSocietyAction } from '@/lib/actions/society';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

export function AppShell({ me, badges, children }: { me: MeResponse; badges?: Record<string, number>; children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = me.memberships.find((m) => m.societyId === me.activeSocietyId);
  const societyName = me.isPlatformAdmin && !active ? 'Platform Admin' : (active?.societyName ?? 'No society selected');
  const roleName = me.isPlatformAdmin ? 'Platform Admin' : (active?.roleName ?? 'Member');

  useEffect(() => setMobileOpen(false), [pathname]);

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <Sidebar me={me} societyName={societyName} roleName={roleName} badges={badges} />
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              className="fixed inset-y-0 left-0 z-50 lg:hidden"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            >
              <Sidebar
                me={me}
                societyName={societyName}
                roleName={roleName}
                badges={badges}
                onNavigate={() => setMobileOpen(false)}
                onClose={() => setMobileOpen(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar me={me} societyName={societyName} roleName={roleName} onMenu={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 pb-28 pt-2 sm:px-6 lg:px-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[1400px]"
          >
            {children}
          </motion.div>
        </main>
      </div>

      <VoiceAssistant me={me} />
    </div>
  );
}

function Topbar({
  me,
  societyName,
  roleName,
  onMenu,
}: {
  me: MeResponse;
  societyName: string;
  roleName: string;
  onMenu: () => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const canSearch = can(me, 'residents.read');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="sticky top-0 z-30 border-b border-border/50 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          onClick={onMenu}
          className="rounded-xl p-2 text-foreground hover:bg-accent lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <SocietySwitcher me={me} societyName={societyName} />

        <div className="flex-1" />

        {canSearch && (
          <form action="/residents" className="relative hidden w-72 md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchRef}
              name="q"
              placeholder="Search residents…"
              className="h-10 w-full rounded-xl border border-border bg-white/80 pl-10 pr-16 text-sm shadow-sm placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-4 focus:ring-primary/15"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
              Ctrl K
            </kbd>
          </form>
        )}

        <div className="flex items-center gap-3 rounded-xl py-1 pl-1 pr-1 sm:pr-3">
          <Avatar name={me.fullName} size="sm" />
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-semibold">{me.fullName}</p>
            <p className="text-[11px] text-muted-foreground">{roleName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SocietySwitcher({ me, societyName }: { me: MeResponse; societyName: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const switchable = me.memberships.length > 1;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => switchable && setOpen((o) => !o)}
        className={cn(
          'flex items-center gap-2.5 rounded-xl border border-border bg-white/80 px-3 py-2 text-sm font-semibold shadow-sm',
          switchable ? 'hover:border-primary/40' : 'cursor-default',
        )}
        aria-haspopup={switchable ? 'listbox' : undefined}
        aria-expanded={switchable ? open : undefined}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-gradient">
          <Building2 className="h-3.5 w-3.5 text-white" />
        </span>
        <span className="max-w-[160px] truncate sm:max-w-[240px]">{societyName}</span>
        {switchable && <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform', open && 'rotate-180')} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="glass-strong absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl p-2"
            role="listbox"
          >
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Switch society</p>
            {me.memberships.map((m) => (
              <form key={m.societyId} action={selectSocietyAction}>
                <input type="hidden" name="societyId" value={m.societyId} />
                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-accent"
                  role="option"
                  aria-selected={m.societyId === me.activeSocietyId}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{m.societyName}</p>
                    <p className="text-xs text-muted-foreground">{m.roleName}</p>
                  </div>
                  {m.societyId === me.activeSocietyId && <Check className="h-4 w-4 text-primary" />}
                </button>
              </form>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
