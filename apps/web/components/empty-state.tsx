import { SceneImage } from '@/components/scene-image';
import { SceneName } from '@/lib/scenes';
import { cn } from '@/lib/utils';

export function EmptyState({
  title,
  description,
  action,
  scene = 'garden',
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  scene?: SceneName;
  className?: string;
}) {
  return (
    <div className={cn('surface flex flex-col items-center gap-5 overflow-hidden px-6 pb-10 pt-0 text-center', className)}>
      <div className="relative -mx-6 h-40 w-[calc(100%+3rem)]">
        <SceneImage scene={scene} className="absolute inset-0" sizes="(min-width: 1024px) 60vw, 100vw" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-white" />
      </div>
      <div className="-mt-6 space-y-1.5">
        <p className="font-display text-2xl">{title}</p>
        {description && <p className="mx-auto max-w-md text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
