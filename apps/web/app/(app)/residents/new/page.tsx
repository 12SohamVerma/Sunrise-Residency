import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import { FormShell } from '@/components/form-shell';
import { ResidentForm } from '@/components/resident-form';
import { createResidentAction } from '@/lib/actions/residents';
import { apiFetch } from '@/lib/api-client';

interface FlatOption {
  id: string;
  number: string;
  block: { name: string };
}

export default async function NewResidentPage() {
  const me = await getMe();
  const societyId = me.activeSocietyId as string;
  const flats = await apiFetch<PaginatedResult<FlatOption>>(`/societies/${societyId}/flats?pageSize=100`);
  const action = createResidentAction.bind(null, societyId);

  return (
    <FormShell
      backHref="/residents"
      backLabel="Back to residents"
      scene="towerA"
      eyebrow="Residents"
      title="New Resident"
    >
      <ResidentForm action={action} flats={flats.items} submitLabel="Create resident" />
    </FormShell>
  );
}
