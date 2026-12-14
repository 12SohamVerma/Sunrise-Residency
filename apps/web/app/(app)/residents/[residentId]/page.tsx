import { getMe } from '@/lib/me';
import { Archive } from 'lucide-react';
import { Avatar } from '@/components/avatar';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormShell } from '@/components/form-shell';
import { ResidentForm } from '@/components/resident-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { archiveResidentAction, updateResidentAction } from '@/lib/actions/residents';
import { apiFetch } from '@/lib/api-client';
import { humanize } from '@/lib/format';
import { can } from '@/lib/nav';

interface ResidentDetail {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  relation: string;
  isPrimary: boolean;
  flat: { number: string; block: { name: string } };
}

export default async function EditResidentPage({ params }: { params: { residentId: string } }) {
  const me = await getMe();
  const societyId = me.activeSocietyId as string;
  const resident = await apiFetch<ResidentDetail>(`/societies/${societyId}/residents/${params.residentId}`);

  const updateAction = updateResidentAction.bind(null, societyId, params.residentId);
  const archiveAction = archiveResidentAction.bind(null, societyId, params.residentId);

  return (
    <FormShell
      backHref="/residents"
      backLabel="Back to residents"
      scene="towerA"
      eyebrow={`Flat ${resident.flat.block.name}-${resident.flat.number}`}
      title={resident.fullName}
      actions={
        can(me, 'residents.delete') && (
          <ConfirmDialog
            trigger={
              <Button variant="glass">
                <Archive className="h-4 w-4" /> Archive
              </Button>
            }
            title="Archive this resident?"
            action={archiveAction}
            confirmLabel="Archive"
          />
        )
      }
    >
      <div className="mb-6 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-accent to-white p-4">
        <Avatar name={resident.fullName} size="lg" />
        <div>
          <p className="font-display text-2xl">{resident.fullName}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <Badge>{humanize(resident.relation)}</Badge>
            {resident.isPrimary && <Badge variant="warning">Primary contact</Badge>}
          </div>
        </div>
      </div>
      <ResidentForm
        action={updateAction}
        showFlatSelect={false}
        defaultValues={{
          fullName: resident.fullName,
          phone: resident.phone,
          email: resident.email ?? undefined,
          relation: resident.relation,
          isPrimary: resident.isPrimary,
        }}
        submitLabel="Save changes"
      />
    </FormShell>
  );
}
