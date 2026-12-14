import { getMe } from '@/lib/me';
import { FormShell } from '@/components/form-shell';
import { StaffForm } from '@/components/staff-form';
import { createStaffAction } from '@/lib/actions/staff';

export default async function NewStaffPage() {
  const me = await getMe();
  const societyId = me.activeSocietyId as string;
  const action = createStaffAction.bind(null, societyId);

  return (
    <FormShell
      backHref="/staff"
      backLabel="Back to staff"
      scene="clubhouse"
      eyebrow="Team"
      title="New Staff Member"
    >
      <StaffForm action={action} />
    </FormShell>
  );
}
