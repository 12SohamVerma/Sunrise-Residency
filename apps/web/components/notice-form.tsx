'use client';

import { noticeCategoryValues } from '@societyos/shared';
import { useFormState, useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NoticeFormState } from '@/lib/actions/notices';
import { humanize } from '@/lib/format';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? 'Publishing...' : 'Publish notice'}
    </Button>
  );
}

export function NoticeForm({ action }: { action: (prev: NoticeFormState, formData: FormData) => Promise<NoticeFormState> }) {
  const [state, formAction] = useFormState(action, {});
  const issue = (path: string) => state.issues?.find((i) => i.path === path)?.message;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required minLength={3} maxLength={150} />
        {issue('title') && <p className="text-sm text-destructive">{issue('title')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="body">Message</Label>
        <textarea
          id="body"
          name="body"
          rows={6}
          required
          maxLength={5000}
          className="flex w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm shadow-sm focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
        />
        {issue('body') && <p className="text-sm text-destructive">{issue('body')}</p>}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <select id="category" name="category" defaultValue="GENERAL" className="native-select">
            {noticeCategoryValues.map((c) => (
              <option key={c} value={c}>
                {humanize(c)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="expiresAt">Show until (optional)</Label>
          <Input id="expiresAt" name="expiresAt" type="date" min={today} />
          {issue('expiresAt') && <p className="text-sm text-destructive">{issue('expiresAt')}</p>}
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-border bg-accent/40 px-4 py-3">
        <input id="isPinned" name="isPinned" type="checkbox" className="h-4 w-4 rounded border-input accent-[hsl(var(--primary))]" />
        <Label htmlFor="isPinned">Pin to top</Label>
      </div>
      {state.error && (
        <p className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">{state.error}</p>
      )}
      <SubmitButton />
    </form>
  );
}
