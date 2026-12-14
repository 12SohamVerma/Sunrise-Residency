import Image from 'next/image';
import { SCENES, SceneName } from '@/lib/scenes';
import { cn } from '@/lib/utils';

/**
 * A framed crop of real photography. Uses next/image (responsive, optimised, lazy)
 * so it doubles as the static fallback for every richer visual.
 */
export function SceneImage({
  scene,
  className,
  imageClassName,
  priority = false,
  sizes = '(min-width: 1024px) 50vw, 100vw',
}: {
  scene: SceneName;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const s = SCENES[scene];
  return (
    <div className={cn('relative overflow-hidden', className)}>
      <Image
        src={s.src}
        alt={s.alt}
        fill
        priority={priority}
        sizes={sizes}
        className={cn('object-cover', imageClassName)}
        style={{ objectPosition: s.focus, transform: `scale(${s.zoom})`, transformOrigin: s.focus }}
      />
    </div>
  );
}
