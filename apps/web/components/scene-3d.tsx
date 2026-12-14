'use client';

import { motion, MotionValue, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { createContext, useContext, useRef } from 'react';
import { cn } from '@/lib/utils';

interface SceneCtx {
  px: MotionValue<number>;
  py: MotionValue<number>;
  enabled: boolean;
}

const Ctx = createContext<SceneCtx | null>(null);

/**
 * A pointer-driven 3D stage. The whole scene tilts in perspective toward the cursor
 * while each <Depth> layer is pushed forward or back along Z and drifts by its own
 * amount, so photography, headings and glass cards separate into real depth planes.
 * Static on touch devices and for reduced-motion users.
 */
export function Scene3D({
  children,
  className,
  tilt = 4,
}: {
  children: React.ReactNode;
  className?: string;
  /** Max rotation in degrees. */
  tilt?: number;
}) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 90, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 90, damping: 18, mass: 0.6 });
  const rotateY = useTransform(sx, [-1, 1], [-tilt, tilt]);
  const rotateX = useTransform(sy, [-1, 1], [tilt * 0.7, -tilt * 0.7]);

  return (
    <Ctx.Provider value={{ px: sx, py: sy, enabled: !reduce }}>
      <div
        ref={ref}
        className={cn('relative', className)}
        style={{ perspective: 1400 }}
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== 'mouse') return;
          const r = ref.current?.getBoundingClientRect();
          if (!r) return;
          px.set(((e.clientX - r.left) / r.width) * 2 - 1);
          py.set(((e.clientY - r.top) / r.height) * 2 - 1);
        }}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
        }}
      >
        <motion.div
          className="relative h-full w-full"
          style={reduce ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        >
          {children}
        </motion.div>
      </div>
    </Ctx.Provider>
  );
}

/**
 * One depth plane inside a Scene3D. Positive `z` floats toward the viewer; negative
 * sinks behind. `drift` is the extra parallax travel in px at the scene's edge.
 */
export function Depth({
  z = 0,
  drift = 0,
  className,
  children,
}: {
  z?: number;
  drift?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ctx = useContext(Ctx);
  const fallbackX = useMotionValue(0);
  const fallbackY = useMotionValue(0);
  const x = useTransform(ctx?.px ?? fallbackX, [-1, 1], [-drift, drift]);
  const y = useTransform(ctx?.py ?? fallbackY, [-1, 1], [-drift * 0.6, drift * 0.6]);

  if (!ctx?.enabled) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} style={{ x, y, z, transformStyle: 'preserve-3d' }}>
      {children}
    </motion.div>
  );
}

/** A soft specular highlight that follows the cursor across the scene. */
export function LightSweep({ className }: { className?: string }) {
  const ctx = useContext(Ctx);
  const fallback = useMotionValue(0);
  const left = useTransform(ctx?.px ?? fallback, [-1, 1], ['10%', '90%']);
  const top = useTransform(ctx?.py ?? fallback, [-1, 1], ['10%', '70%']);
  if (!ctx?.enabled) return null;
  return (
    <motion.div
      aria-hidden
      className={cn('pointer-events-none absolute h-[60%] w-[45%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/10 blur-3xl', className)}
      style={{ left, top }}
    />
  );
}
