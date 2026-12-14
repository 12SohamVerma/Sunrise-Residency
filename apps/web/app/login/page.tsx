import { Building } from 'lucide-react';
import { LoginForm } from '@/components/login-form';
import { FadeIn } from '@/components/motion';
import { Depth, LightSweep, Scene3D } from '@/components/scene-3d';
import { SceneImage } from '@/components/scene-image';

export default function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-navy-950">
      <Scene3D tilt={2} className="min-h-screen">
        <Depth z={-80} drift={24} className="absolute -inset-[18%]">
          <SceneImage scene="hero" className="absolute inset-0" priority sizes="100vw" />
        </Depth>
        <div className="absolute -inset-[10%] bg-gradient-to-r from-navy-950/90 via-navy-950/50 to-navy-950/30 lg:from-navy-950/75 lg:via-navy-950/25 lg:to-navy-950/70" />
        <LightSweep />

        <div className="relative flex min-h-screen" style={{ transformStyle: 'preserve-3d' }}>
          {/* Brand */}
          <Depth z={60} drift={-10} className="hidden flex-1 flex-col justify-between p-12 text-white lg:flex xl:p-16">
            <FadeIn className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient shadow-glow">
                <Building className="h-6 w-6" />
              </div>
              <p className="font-display text-3xl">SocietyOS</p>
            </FadeIn>
            <FadeIn delay={0.15}>
              <h1 className="font-display text-7xl leading-[0.95] xl:text-8xl">
                Smart living,
                <br />
                <span className="bg-gradient-to-r from-blue-300 to-violet-300 bg-clip-text text-transparent">simply managed.</span>
              </h1>
            </FadeIn>
            <span />
          </Depth>

          {/* Sign-in card */}
          <Depth z={110} drift={-18} className="flex w-full items-center justify-center p-4 sm:p-8 lg:w-[520px] lg:shrink-0 xl:w-[560px]">
            <FadeIn delay={0.1} className="w-full max-w-md">
              <div className="mb-8 flex items-center justify-center gap-3 text-white lg:hidden">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient shadow-glow">
                  <Building className="h-6 w-6" />
                </div>
                <p className="font-display text-3xl">SocietyOS</p>
              </div>
              <div className="rounded-3xl border border-white/20 bg-white/10 p-1.5 shadow-depth backdrop-blur-2xl">
                <div className="rounded-[1.25rem] bg-white/95 p-7 sm:p-9">
                  <h2 className="mb-7 font-display text-4xl">Sign in</h2>
                  <LoginForm next={searchParams.next} />
                </div>
              </div>
            </FadeIn>
          </Depth>
        </div>
      </Scene3D>
    </div>
  );
}
