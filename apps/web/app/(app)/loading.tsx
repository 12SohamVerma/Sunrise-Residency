import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-navy-900 shadow-depth">
        <div className="animate-shimmer absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.08)_50%,transparent_70%)] bg-[length:200%_100%]" />
        <div className="relative space-y-3 p-6 md:p-8">
          <div className="h-3 w-24 rounded-full bg-white/15" />
          <div className="h-10 w-64 max-w-full rounded-lg bg-white/20" />
          <div className="h-16" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}
