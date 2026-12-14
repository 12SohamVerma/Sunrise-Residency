import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { FadeIn } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { SceneName } from '@/lib/scenes';

/** Consistent layout for create/edit pages: back link, 3D banner, form surface. */
export function FormShell({
  title,
  eyebrow,
  backHref,
  backLabel,
  scene = 'towerB',
  actions,
  children,
}: {
  title: string;
  eyebrow?: string;
  backHref: string;
  backLabel: string;
  scene?: SceneName;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6 pt-4">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {backLabel}
      </Link>
      <PageHeader scene={scene} eyebrow={eyebrow} title={title} actions={actions} />
      <FadeIn delay={0.1}>
        <div className="surface max-w-3xl p-6 md:p-8">{children}</div>
      </FadeIn>
    </div>
  );
}

export function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-b border-border/70 pb-6 last-of-type:border-0 last-of-type:pb-0">
      <h2 className="font-display text-xl">{title}</h2>
      {children}
    </section>
  );
}
