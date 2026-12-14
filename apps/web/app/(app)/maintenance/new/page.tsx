import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import { FormShell } from '@/components/form-shell';
import { MaintenanceForm } from '@/components/maintenance-form';
import { createMaintenanceAction } from '@/lib/actions/maintenance';
import { apiFetch } from '@/lib/api-client';
import { can } from '@/lib/nav';

interface FlatOption {
  id: string;
  number: string;
  block: { name: string };
}

export default async function NewMaintenancePage() {
  const me = await getMe();
  const societyId = me.activeSocietyId as string;
  const flats = can(me, 'property.read')
    ? await apiFetch<PaginatedResult<FlatOption>>(`/societies/${societyId}/flats?pageSize=100`)
        .then((r) => r.items)
        .catch(() => [])
    : [];
  const action = createMaintenanceAction.bind(null, societyId);

  return (
    <FormShell backHref="/maintenance" backLabel="Maintenance" scene="clubhouse" title="New Request">
      <MaintenanceForm action={action} flats={flats} />
    </FormShell>
  );
}
