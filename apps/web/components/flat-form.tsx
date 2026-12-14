'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FlatFormState } from '@/lib/actions/flats';

interface BlockOption {
  id: string;
  name: string;
  building: { name: string };
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? 'Saving...' : 'Create flat'}
    </Button>
  );
}

export function FlatForm({
  action,
  blocks,
}: {
  action: (prev: FlatFormState, formData: FormData) => Promise<FlatFormState>;
  blocks: BlockOption[];
}) {
  const [state, formAction] = useFormState(action, {});
  const issue = (path: string) => state.issues?.find((i) => i.path === path)?.message;

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="blockId">Block</Label>
        <select
          id="blockId"
          name="blockId"
          defaultValue=""
          required
          className="native-select"
        >
          <option value="" disabled>
            Select a block
          </option>
          {blocks.map((b) => (
            <option key={b.id} value={b.id}>
              {b.building.name} / {b.name}
            </option>
          ))}
        </select>
        {issue('blockId') && <p className="text-sm text-destructive">{issue('blockId')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="number">Flat number</Label>
        <Input id="number" name="number" required />
        {issue('number') && <p className="text-sm text-destructive">{issue('number')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="floorNumber">Floor</Label>
        <Input id="floorNumber" name="floorNumber" type="number" min={0} required />
        {issue('floorNumber') && <p className="text-sm text-destructive">{issue('floorNumber')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="type">Type (optional)</Label>
        <Input id="type" name="type" placeholder="2BHK" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="areaSqft">Area, sq ft (optional)</Label>
        <Input id="areaSqft" name="areaSqft" type="number" min={0} step="0.01" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          name="status"
          defaultValue="VACANT"
          className="native-select"
        >
          <option value="VACANT">Vacant</option>
          <option value="OCCUPIED">Occupied</option>
          <option value="UNDER_MAINTENANCE">Under maintenance</option>
        </select>
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <SubmitButton />
    </form>
  );
}
