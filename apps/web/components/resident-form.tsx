'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ResidentFormState } from '@/lib/actions/residents';

interface FlatOption {
  id: string;
  number: string;
  block: { name: string };
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? 'Saving...' : label}
    </Button>
  );
}

export function ResidentForm({
  action,
  flats,
  defaultValues,
  submitLabel,
  showFlatSelect = true,
}: {
  action: (prev: ResidentFormState, formData: FormData) => Promise<ResidentFormState>;
  flats?: FlatOption[];
  defaultValues?: {
    flatId?: string;
    fullName?: string;
    phone?: string;
    email?: string;
    relation?: string;
    isPrimary?: boolean;
  };
  submitLabel: string;
  showFlatSelect?: boolean;
}) {
  const [state, formAction] = useFormState(action, {});
  const issue = (path: string) => state.issues?.find((i) => i.path === path)?.message;

  return (
    <form action={formAction} className="space-y-5">
      {showFlatSelect && (
        <div className="space-y-2">
          <Label htmlFor="flatId">Flat</Label>
          <select
            id="flatId"
            name="flatId"
            defaultValue={defaultValues?.flatId ?? ''}
            required
            className="native-select"
          >
            <option value="" disabled>
              Select a flat
            </option>
            {flats?.map((f) => (
              <option key={f.id} value={f.id}>
                {f.block.name}-{f.number}
              </option>
            ))}
          </select>
          {issue('flatId') && <p className="text-sm text-destructive">{issue('flatId')}</p>}
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" name="fullName" defaultValue={defaultValues?.fullName} required />
        {issue('fullName') && <p className="text-sm text-destructive">{issue('fullName')}</p>}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" name="phone" defaultValue={defaultValues?.phone} required pattern="\d{10}" title="10 digit phone number" />
        {issue('phone') && <p className="text-sm text-destructive">{issue('phone')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email (optional)</Label>
        <Input id="email" name="email" type="email" defaultValue={defaultValues?.email} />
        {issue('email') && <p className="text-sm text-destructive">{issue('email')}</p>}
      </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="relation">Relation</Label>
        <select
          id="relation"
          name="relation"
          defaultValue={defaultValues?.relation ?? 'OWNER'}
          className="native-select"
        >
          <option value="OWNER">Owner</option>
          <option value="TENANT">Tenant</option>
          <option value="FAMILY_MEMBER">Family member</option>
        </select>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-border bg-accent/40 px-4 py-3">
        <input
          id="isPrimary"
          name="isPrimary"
          type="checkbox"
          defaultChecked={defaultValues?.isPrimary}
          className="h-4 w-4 rounded border-input accent-[hsl(var(--primary))]"
        />
        <Label htmlFor="isPrimary">Primary contact for this flat</Label>
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <SubmitButton label={submitLabel} />
    </form>
  );
}
