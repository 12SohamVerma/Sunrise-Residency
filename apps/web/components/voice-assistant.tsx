'use client';

import { MeResponse } from '@societyos/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { Keyboard, Loader2, LogOut, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assistantOverviewAction, SocietyOverview } from '@/lib/actions/assistant';
import { logoutAction } from '@/lib/actions/auth';
import { Intent, parseIntent, SUGGESTIONS } from '@/lib/assistant-intents';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

export const ASSISTANT_OPEN_EVENT = 'societyos:assistant-open';

type Phase = 'idle' | 'listening' | 'processing' | 'speaking';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  confirm?: 'logout';
}

// Minimal typing for the Web Speech API (not in lib.dom for all TS versions).
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => SpeechRecognitionLike) | null;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function VoiceAssistant({ me }: { me: MeResponse }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [interim, setInterim] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [voiceOut, setVoiceOut] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const idRef = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => setSpeechSupported(getRecognitionCtor() !== null), []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(ASSISTANT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ASSISTANT_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, interim]);

  const push = useCallback((m: Omit<Message, 'id'>) => {
    idRef.current += 1;
    setMessages((prev) => [...prev, { ...m, id: idRef.current }]);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!voiceOut || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setPhase('idle');
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      utter.onend = () => setPhase('idle');
      utter.onerror = () => setPhase('idle');
      setPhase('speaking');
      window.speechSynthesis.speak(utter);
    },
    [voiceOut],
  );

  const reply = useCallback(
    (text: string, extra?: Partial<Message>) => {
      push({ role: 'assistant', text, ...extra });
      speak(text);
    },
    [push, speak],
  );

  const respond = useCallback(
    async (intent: Intent) => {
      switch (intent.kind) {
        case 'help':
          return reply(`You can ask me to open pages or answer questions about your society. Try: “${SUGGESTIONS[0]}” or “${SUGGESTIONS[1]}”.`);
        case 'unknown':
          return reply("Sorry, I didn't catch a command there. Try “show residents”, “find vacant flats”, or “give me a society overview”.");
        case 'destructive':
          return reply(
            "I don't archive or delete records by voice. Open the record and use its Archive button, which asks you to confirm first.",
          );
        case 'logout':
          return reply('Do you want to log out of SocietyOS?', { confirm: 'logout' });
        case 'navigate':
          if (!can(me, intent.permission)) return reply(`Your role doesn't have access to ${intent.label}.`);
          router.push(intent.href);
          return reply(`Opening ${intent.label}.`);
        case 'count':
        case 'overview': {
          if (!me.activeSocietyId) return reply("You're not working in a society right now, so there's nothing to report.");
          setPhase('processing');
          let o: SocietyOverview;
          try {
            o = await assistantOverviewAction();
          } catch {
            return reply("I couldn't reach the society data just now. Please try again.");
          }
          if (intent.kind === 'overview') {
            const parts: string[] = [];
            if (o.flats) {
              const rate = o.flats.total ? Math.round((o.flats.occupied / o.flats.total) * 100) : 0;
              parts.push(
                `${plural(o.flats.total, 'flat')}, ${rate}% occupied — ${o.flats.occupied} occupied, ${o.flats.vacant} vacant and ${o.flats.maintenance} under maintenance`,
              );
            }
            if (o.residents !== null) parts.push(`${plural(o.residents, 'registered resident')}`);
            if (o.staff !== null) parts.push(`${plural(o.staff, 'staff member')}`);
            if (o.openRequests !== null) parts.push(`${plural(o.openRequests, 'open maintenance request')}`);
            if (o.notices !== null) parts.push(`${plural(o.notices, 'active notice')}`);
            if (parts.length === 0) return reply("Your role can't read flats, residents or staff, so I can't build an overview.");
            return reply(`${o.societyName ?? 'Your society'} has ${parts.join('; ')}.`);
          }
          const m = intent.metric;
          if (m === 'residents') {
            return o.residents === null ? reply("Your role can't view residents.") : reply(`There are ${plural(o.residents, 'registered resident')}.`);
          }
          if (m === 'staff') {
            return o.staff === null ? reply("Your role can't view staff.") : reply(`There are ${plural(o.staff, 'staff member')}.`);
          }
          if (m === 'requests') {
            return o.openRequests === null
              ? reply("Your role can't view maintenance requests.")
              : reply(`There ${o.openRequests === 1 ? 'is' : 'are'} ${plural(o.openRequests, 'open maintenance request')}.`);
          }
          if (m === 'notices') {
            return o.notices === null ? reply("Your role can't view notices.") : reply(`There ${o.notices === 1 ? 'is' : 'are'} ${plural(o.notices, 'active notice')}.`);
          }
          if (!o.flats) return reply("Your role can't view flats.");
          if (m === 'flats') return reply(`There are ${plural(o.flats.total, 'flat')} in total.`);
          if (m === 'vacant') return reply(`${plural(o.flats.vacant, 'flat')} ${o.flats.vacant === 1 ? 'is' : 'are'} vacant.`);
          if (m === 'occupied') return reply(`${plural(o.flats.occupied, 'flat')} ${o.flats.occupied === 1 ? 'is' : 'are'} occupied.`);
          return reply(`${plural(o.flats.maintenance, 'flat')} ${o.flats.maintenance === 1 ? 'is' : 'are'} under maintenance.`);
        }
      }
    },
    [me, reply, router],
  );

  const handle = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      push({ role: 'user', text: clean });
      setInput('');
      setInterim('');
      setPhase('processing');
      await respond(parseIntent(clean));
    },
    [push, respond],
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    setMicError(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = '';
    rec.onresult = (e) => {
      let partial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else partial += r[0].transcript;
      }
      setInterim(finalText + partial);
    };
    rec.onerror = (e) => {
      setMicError(e.error === 'not-allowed' ? 'Microphone access was blocked. Allow it in your browser, or type below.' : `Voice input stopped (${e.error}).`);
    };
    rec.onend = () => {
      recognitionRef.current = null;
      if (finalText.trim()) void handle(finalText);
      else {
        setInterim('');
        setPhase('idle');
      }
    };
    recognitionRef.current = rec;
    setPhase('listening');
    rec.start();
  }, [handle]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const status =
    phase === 'listening' ? 'Listening…' : phase === 'processing' ? 'Thinking…' : phase === 'speaking' ? 'Speaking…' : 'Ready';

  return (
    <>
      {/* Floating trigger */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => setOpen(true)}
            className="group fixed bottom-6 right-6 z-40 flex items-center gap-3 rounded-full bg-navy-900/90 py-2 pl-5 pr-2 text-white shadow-depth ring-1 ring-white/10 backdrop-blur-xl"
            aria-label="Open SocietyOS assistant"
          >
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-semibold leading-tight">Ask SocietyOS</span>
              <span className="block text-[11px] text-white/60">“Show vacant flats”</span>
            </span>
            <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-brand-gradient shadow-glow">
              <span className="absolute inset-0 animate-pulse-ring rounded-full bg-violet-500/50" />
              <Mic className="relative h-5 w-5" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="fixed bottom-4 right-4 z-50 flex max-h-[min(640px,calc(100vh-2rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl bg-navy-950/95 text-white shadow-depth ring-1 ring-white/10 backdrop-blur-2xl"
            aria-label="SocietyOS assistant"
          >
            <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-violet-600/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-blue-600/25 blur-3xl" />

            <header className="relative flex items-center gap-3 border-b border-white/10 px-5 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="font-display text-2xl">SocietyOS Assistant</p>
                <p className="flex items-center gap-1.5 text-[11px] text-white/60">
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      phase === 'idle' ? 'bg-emerald-400' : phase === 'listening' ? 'animate-pulse bg-rose-400' : 'animate-pulse bg-blue-400',
                    )}
                  />
                  {status}
                </p>
              </div>
              <button
                onClick={() => {
                  setVoiceOut((v) => !v);
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                }}
                className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label={voiceOut ? 'Mute spoken replies' : 'Unmute spoken replies'}
                title={voiceOut ? 'Mute spoken replies' : 'Unmute spoken replies'}
              >
                {voiceOut ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                onClick={() => {
                  recognitionRef.current?.abort();
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                  setPhase('idle');
                  setOpen(false);
                }}
                className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="Close assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div ref={listRef} className="relative flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
              {messages.length === 0 && (
                <div className="space-y-3">
                  <p className="text-sm text-white/70">
                    Hi {me.fullName.split(' ')[0]}, how can I help?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => void handle(s)}
                        className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/85 transition-colors hover:border-white/30 hover:bg-white/10"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                      m.role === 'user' ? 'rounded-br-md bg-brand-gradient text-white' : 'rounded-bl-md bg-white/10 text-white/90',
                    )}
                  >
                    {m.text}
                    {m.confirm === 'logout' && (
                      <div className="mt-2.5 flex gap-2">
                        <form action={logoutAction}>
                          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-navy-900">
                            <LogOut className="h-3.5 w-3.5" /> Log out
                          </button>
                        </form>
                        <button
                          onClick={() => reply('Okay, staying signed in.')}
                          className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              {phase === 'listening' && (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md border border-dashed border-white/25 px-3.5 py-2.5 text-sm italic text-white/70">
                    {interim || 'Listening…'}
                  </div>
                </div>
              )}
              {phase === 'processing' && (
                <div className="flex items-center gap-2 text-xs text-white/60">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking your society data…
                </div>
              )}
            </div>

            <div className="relative space-y-3 border-t border-white/10 px-5 pb-5 pt-4">
              {speechSupported && (
                <div className="flex flex-col items-center gap-2">
                  <Waveform active={phase === 'listening' || phase === 'speaking'} />
                  <button
                    onClick={phase === 'listening' ? stopListening : startListening}
                    disabled={phase === 'processing'}
                    className={cn(
                      'relative flex h-16 w-16 items-center justify-center rounded-full shadow-glow transition-transform hover:scale-105 disabled:opacity-60',
                      phase === 'listening' ? 'bg-gradient-to-br from-rose-500 to-fuchsia-600' : 'bg-brand-gradient',
                    )}
                    aria-label={phase === 'listening' ? 'Stop listening' : 'Start voice command'}
                  >
                    {phase === 'listening' && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-rose-500/50" />}
                    {phase === 'listening' ? <MicOff className="relative h-6 w-6" /> : <Mic className="relative h-6 w-6" />}
                  </button>
                  <p className="text-[11px] text-white/50">{phase === 'listening' ? 'Tap to stop' : 'Tap to speak'}</p>
                </div>
              )}
              {micError && <p className="text-center text-xs text-rose-300">{micError}</p>}
              {!speechSupported && (
                <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-white/50">
                  <Keyboard className="h-3.5 w-3.5" /> Voice input isn&apos;t supported in this browser — type instead.
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handle(input);
                }}
                className="flex items-center gap-2 rounded-2xl bg-white/10 p-1.5 pl-4 ring-1 ring-white/10 focus-within:ring-white/30"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a command…"
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
                  aria-label="Type a command"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || phase === 'processing'}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient disabled:opacity-40"
                  aria-label="Send"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

function Waveform({ active }: { active: boolean }) {
  const bars = [0.35, 0.6, 0.9, 0.55, 1, 0.7, 0.45, 0.8, 0.5, 0.3];
  return (
    <div className="flex h-8 items-center gap-1" aria-hidden>
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className="w-1 rounded-full bg-gradient-to-t from-blue-400 to-violet-400"
          animate={active ? { height: [`${h * 30}%`, `${100 - h * 40}%`, `${h * 30}%`] } : { height: '15%' }}
          transition={active ? { duration: 0.9 + (i % 3) * 0.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.05 } : { duration: 0.3 }}
        />
      ))}
    </div>
  );
}
