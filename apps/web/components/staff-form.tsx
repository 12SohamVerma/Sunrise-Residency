'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StaffFormState } from '@/lib/actions/staff';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? 'Saving...' : 'Create staff member'}
    </Button>
  );
}

export function StaffForm({ action }: { action: (prev: StaffFormState, formData: FormData) => Promise<StaffFormState> }) {
  const [state, formAction] = useFormState(action, {});
  const issue = (path: string) => state.issues?.find((i) => i.path === path)?.message;

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="employeeCode">Employee code</Label>
        <Input id="employeeCode" name="employeeCode" required />
        {issue('employeeCode') && <p className="text-sm text-destructive">{issue('employeeCode')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" name="fullName" required />
        {issue('fullName') && <p className="text-sm text-destructive">{issue('fullName')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Input id="role" name="role" placeholder="Security Guard" required />
        {issue('role') && <p className="text-sm text-destructive">{issue('role')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" name="phone" required pattern="\d{10}" title="10 digit phone number" />
        {issue('phone') && <p className="text-sm text-destructive">{issue('phone')}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email (optional)</Label>
        <Input id="email" name="email" type="email" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="joiningDate">Joining date</Label>
        <Input id="joiningDate" name="joiningDate" type="date" required />
        {issue('joiningDate') && <p className="text-sm text-destructive">{issue('joiningDate')}</p>}
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <SubmitButton />
    </form>
  );
}
