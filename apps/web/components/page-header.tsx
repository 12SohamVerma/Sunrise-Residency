import { FadeIn } from '@/components/motion';
import { Depth, LightSweep, Scene3D } from '@/components/scene-3d';
import { SceneImage } from '@/components/scene-image';
import { SceneName } from '@/lib/scenes';
import { cn } from '@/lib/utils';

/** Photographic 3D page banner shared by every section. */
export function PageHeader({
  title,
  eyebrow,
  actions,
  scene = 'skyline',
  children,
  className,
}: {
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  scene?: SceneName;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <FadeIn>
      <header className={cn('relative isolate overflow-hidden rounded-2xl bg-navy-900 shadow-depth', className)}>
        <Scene3D tilt={2.5}>
          <Depth z={-60} drift={14} className="absolute -inset-[14%]">
            <SceneImage scene={scene} className="absolute inset-0" priority sizes="(min-width: 1024px) 80vw, 100vw" />
          </Depth>
          <div className="photo-scrim absolute -inset-[6%]" />
          <LightSweep />
          <Depth z={30} drift={-4} className="relative">
            <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:justify-between md:p-8">
              <div className="space-y-1">
                {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200/90">{eyebrow}</p>}
                <h1 className="font-display text-4xl text-white md:text-5xl">{title}</h1>
              </div>
              {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {children && <div className="px-6 pb-6 md:px-8 md:pb-8">{children}</div>}
          </Depth>
        </Scene3D>
      </header>
    </FadeIn>
  );
}
