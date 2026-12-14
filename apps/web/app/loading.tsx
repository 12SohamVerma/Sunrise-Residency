export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950">
      <div className="flex flex-col items-center gap-5">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 animate-pulse-ring rounded-2xl bg-primary/40" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
            <svg viewBox="0 0 24 24" className="h-8 w-8 text-white" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 21V8l6-4v17M10 21V4l10 5v12M2 21h20M14 11h2M14 15h2M6 11h1M6 15h1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <p className="font-display text-3xl tracking-wide text-white">SocietyOS</p>
        <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
          <div className="animate-shimmer h-full w-full bg-[linear-gradient(90deg,transparent,hsl(var(--primary)),transparent)] bg-[length:200%_100%]" />
        </div>
      </div>
    </div>
  );
}
