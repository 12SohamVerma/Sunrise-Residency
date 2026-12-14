'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormSection } from '@/components/form-shell';
import { SocietySettingsFormState } from '@/lib/actions/society-settings';

interface Defaults {
  name: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  contactPhone: string;
  contactEmail: string;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? 'Saving...' : 'Save changes'}
    </Button>
  );
}

export function SocietySettingsForm({
  action,
  defaultValues,
}: {
  action: (prev: SocietySettingsFormState, formData: FormData) => Promise<SocietySettingsFormState>;
  defaultValues: Defaults;
}) {
  const [state, formAction] = useFormState(action, {});
  const issue = (path: string) => state.issues?.find((i) => i.path === path)?.message;

  return (
    <form action={formAction} className="space-y-5">
      <FormSection title="Profile">
      <div className="space-y-2">
        <Label htmlFor="name">Society name</Label>
        <Input id="name" name="name" defaultValue={defaultValues.name} required />
        {issue('name') && <p className="text-sm text-destructive">{issue('name')}</p>}
      </div>
      </FormSection>
      <FormSection title="Address">
      <div className="space-y-2">
        <Label htmlFor="addressLine1">Address</Label>
        <Input id="addressLine1" name="addressLine1" defaultValue={defaultValues.addressLine1} required />
        {issue('addressLine1') && <p className="text-sm text-destructive">{issue('addressLine1')}</p>}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="city">City</Label>
          <Input id="city" name="city" defaultValue={defaultValues.city} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="state">State</Label>
          <Input id="state" name="state" defaultValue={defaultValues.state} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pincode">Pincode</Label>
          <Input id="pincode" name="pincode" defaultValue={defaultValues.pincode} required />
        </div>
      </div>
      </FormSection>
      <FormSection title="Contact">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="contactPhone">Contact phone</Label>
        <Input id="contactPhone" name="contactPhone" defaultValue={defaultValues.contactPhone} required pattern="\d{10}" />
        {issue('contactPhone') && <p className="text-sm text-destructive">{issue('contactPhone')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="contactEmail">Contact email</Label>
        <Input id="contactEmail" name="contactEmail" type="email" defaultValue={defaultValues.contactEmail} required />
        {issue('contactEmail') && <p className="text-sm text-destructive">{issue('contactEmail')}</p>}
      </div>
      </div>
      </FormSection>
      {state.error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">{state.error}</p>}
      {state.success && <p className="rounded-xl border border-success/20 bg-success/10 px-4 py-2.5 text-sm font-medium text-success">Changes saved.</p>}
      <SubmitButton />
    </form>
  );
}
