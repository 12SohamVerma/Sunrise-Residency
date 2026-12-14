import { getMe } from '@/lib/me';
import { Building2, Mail, MapPin, Phone } from 'lucide-react';
import { FadeIn } from '@/components/motion';
import { SceneImage } from '@/components/scene-image';
import { SocietySettingsForm } from '@/components/society-settings-form';
import { updateSocietySettingsAction } from '@/lib/actions/society-settings';
import { apiFetch } from '@/lib/api-client';

interface SocietyDetail {
  id: string;
  name: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  contactPhone: string;
  contactEmail: string;
}

export default async function SocietySettingsPage() {
  const me = await getMe();
  const societyId = me.activeSocietyId as string;
  const society = await apiFetch<SocietyDetail>(`/societies/${societyId}`);
  const action = updateSocietySettingsAction.bind(null, societyId);

  return (
    <div className="space-y-6 pt-4">
      {/* Architectural cover */}
      <FadeIn>
        <section className="surface overflow-hidden">
          <div className="relative h-52 md:h-64">
            <SceneImage scene="hero" className="absolute inset-0" priority sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/20 to-transparent" />
            <p className="absolute right-5 top-5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
              Society Settings
            </p>
          </div>
          <div className="relative flex flex-col gap-4 px-6 pb-6 md:flex-row md:items-end md:px-8">
            <div className="-mt-12 flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-depth ring-4 ring-white">
              <Building2 className="h-11 w-11" />
            </div>
            <div className="flex-1">
              <h1 className="font-display text-4xl md:text-5xl">{society.name}</h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" /> {society.addressLine1}, {society.city}, {society.state} {society.pincode}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-3 py-2">
                <Phone className="h-4 w-4 text-primary" /> {society.contactPhone}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-3 py-2">
                <Mail className="h-4 w-4 text-primary" /> {society.contactEmail}
              </span>
            </div>
          </div>
        </section>
      </FadeIn>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <FadeIn delay={0.1} className="lg:col-span-8">
          <div className="surface p-6 md:p-8">
            <h2 className="mb-6 font-display text-3xl">Society details</h2>
            <SocietySettingsForm action={action} defaultValues={society} />
          </div>
        </FadeIn>
        <FadeIn delay={0.18} className="lg:col-span-4">
          <div className="space-y-4">
            {[
              { scene: 'pool' as const, title: 'Amenities' },
              { scene: 'towerC' as const, title: 'Towers' },
            ].map((c) => (
              <div key={c.title} className="relative isolate h-44 overflow-hidden rounded-2xl bg-navy-900 shadow-depth">
                <SceneImage scene={c.scene} className="absolute inset-0 -z-10" sizes="(min-width: 1024px) 30vw, 100vw" />
                <div className="photo-scrim-bottom absolute inset-0 -z-10" />
                <div className="flex h-full flex-col justify-end p-5 text-white">
                  <h3 className="font-display text-3xl">{c.title}</h3>
                </div>
              </div>
            ))}
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
