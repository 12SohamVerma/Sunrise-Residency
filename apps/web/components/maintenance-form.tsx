'use client';

import { maintenanceCategoryValues, maintenancePriorityValues } from '@societyos/shared';
import { useFormState, useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MaintenanceFormState } from '@/lib/actions/maintenance';
import { humanize } from '@/lib/format';

interface FlatOption {
  id: string;
  number: string;
  block: { name: string };
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? 'Saving...' : 'Raise request'}
    </Button>
  );
}

export function MaintenanceForm({
  action,
  flats,
}: {
  action: (prev: MaintenanceFormState, formData: FormData) => Promise<MaintenanceFormState>;
  flats: FlatOption[];
}) {
  const [state, formAction] = useFormState(action, {});
  const issue = (path: string) => state.issues?.find((i) => i.path === path)?.message;

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required minLength={3} maxLength={150} placeholder="Water leakage in bathroom" />
        {issue('title') && <p className="text-sm text-destructive">{issue('title')}</p>}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <select id="category" name="category" defaultValue="OTHER" className="native-select">
            {maintenanceCategoryValues.map((c) => (
              <option key={c} value={c}>
                {humanize(c)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priority</Label>
          <select id="priority" name="priority" defaultValue="MEDIUM" className="native-select">
            {maintenancePriorityValues.map((p) => (
              <option key={p} value={p}>
                {humanize(p)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="flatId">Flat</Label>
          <select id="flatId" name="flatId" defaultValue="" className="native-select">
            <option value="">Common area</option>
            {flats.map((f) => (
              <option key={f.id} value={f.id}>
                {f.block.name}-{f.number}
              </option>
            ))}
          </select>
          {issue('flatId') && <p className="text-sm text-destructive">{issue('flatId')}</p>}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Details</Label>
        <textarea
          id="description"
          name="description"
          rows={4}
          maxLength={2000}
          className="flex w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm shadow-sm placeholder:text-muted-foreground/80 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
        />
      </div>
      {state.error && (
        <p className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">{state.error}</p>
      )}
      <SubmitButton />
    </form>
  );
}
