import { getMe } from '@/lib/me';
import { FormShell } from '@/components/form-shell';
import { NoticeForm } from '@/components/notice-form';
import { createNoticeAction } from '@/lib/actions/notices';

export default async function NewNoticePage() {
  const me = await getMe();
  const action = createNoticeAction.bind(null, me.activeSocietyId as string);

  return (
    <FormShell backHref="/notices" backLabel="Notices" scene="garden" title="New Notice">
      <NoticeForm action={action} />
    </FormShell>
  );
}
