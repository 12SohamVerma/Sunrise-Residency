import { getMe } from '@/lib/me';
import { EmptyState } from '@/components/empty-state';
import { FlatForm } from '@/components/flat-form';
import { FormShell } from '@/components/form-shell';
import { createFlatAction } from '@/lib/actions/flats';
import { apiFetch } from '@/lib/api-client';

interface BlockOption {
  id: string;
  name: string;
  building: { name: string };
}

export default async function NewFlatPage() {
  const me = await getMe();
  const societyId = me.activeSocietyId as string;
  const blocks = await apiFetch<BlockOption[]>(`/societies/${societyId}/blocks`);
  const action = createFlatAction.bind(null, societyId);

  return (
    <FormShell
      backHref="/flats"
      backLabel="Back to flats"
      scene="towerB"
      eyebrow="Property"
      title="New Flat"
    >
      {blocks.length === 0 ? (
        <EmptyState
          className="shadow-none"
          scene="towerB"
          title="No blocks yet"
          description="Add a building and block first."
        />
      ) : (
        <FlatForm action={action} blocks={blocks} />
      )}
    </FormShell>
  );
}
