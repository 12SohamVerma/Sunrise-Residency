import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ErrorState({ title = 'Something went wrong', description, className }: { title?: string; description?: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-gradient-to-b from-destructive/5 to-white py-16 text-center shadow-soft',
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
        <AlertTriangle className="h-6 w-6 text-destructive" />
      </div>
      <div className="space-y-1">
        <p className="font-display font-bold text-destructive">{title}</p>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
    </div>
  );
}
