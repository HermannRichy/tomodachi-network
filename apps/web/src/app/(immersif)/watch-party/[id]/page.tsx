'use client';
import { use, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { reactionMeta, timecode, useAddMoment, useApi, useDanmaku, useHeat, useSendDanmaku, useWatchParty } from '@tomodachi/client';
import type { DanmakuView, ReactionKind } from '@tomodachi/types';
import { Icon } from '@/components/icon';
import { Avatar, cx, IconButton, Img, Kami, Pill } from '@/components/ui';
import { buzz } from '@/lib/haptics';
import { useSocket } from '@/lib/realtime';

const DURATION = 1440;
const lane = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 6;

/** Watch party : minuteur commun (pas de vidéo), danmaku qui traverse l'écran, réactions horodatées. */
export default function WatchPartyPage({ params }: PageProps<'/watch-party/[id]'>) {
  const { id } = use(params);
  const party = useWatchParty(id);
  const danmaku = useDanmaku(id);
  const api = useApi();
  const qc = useQueryClient();
  const socket = useSocket();
  const p = party.data;
  const heat = useHeat(p?.anime.id ?? '', p?.episode ?? 1);
  const moment = useAddMoment(p?.anime.id ?? '', p?.episode ?? 1);
  const send = useSendDanmaku(id);
  const [text, setText] = useState('');
  const [base, setBase] = useState<{ pos: number; at: number; live: boolean } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (p) setBase({ pos: p.position, at: Date.now(), live: p.status === 'live' });
  }, [p]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (p && !p.joined) void api.joinParty(id);
  }, [p, api, id]);
  useEffect(() => {
    if (!socket) return;
    socket.emit('party:join', { id });
    const onSync = (e: { position: number; status: string }) => setBase({ pos: e.position, at: Date.now(), live: e.status === 'live' });
    const onNew = (d: DanmakuView) => qc.setQueryData<DanmakuView[]>(['danmaku', id], (l) => (l?.some((x) => x.id === d.id) ? l : [...(l ?? []), d]));
    socket.on('party:sync', onSync);
    socket.on('danmaku:new', onNew);
    return () => { socket.emit('party:leave', { id }); socket.off('party:sync', onSync); socket.off('danmaku:new', onNew); };
  }, [socket, id, qc]);

  const pos = base ? Math.min(DURATION, base.pos + (base.live ? (now - base.at) / 1000 : 0)) : 0;
  const flying = useMemo(() => (danmaku.data ?? []).filter((d) => d.atSeconds <= pos && d.atSeconds > pos - 8), [danmaku.data, pos]);
  const recent = useMemo(() => [...(danmaku.data ?? [])].filter((d) => d.atSeconds <= pos).slice(-4).reverse(), [danmaku.data, pos]);

  const react = (k: ReactionKind) => {
    buzz([14, 30, 24]);
    const at = Math.floor(pos);
    send.mutate({ text: reactionMeta[k].shout, at });
    moment.mutate(at);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    send.mutate({ text: text.trim(), at: Math.floor(pos) });
    setText('');
  };
  const host = async (action: 'start' | 'pause' | 'resume') => {
    const v = await api.partyState(id, action, Math.floor(pos));
    setBase({ pos: v.position, at: Date.now(), live: v.status === 'live' });
  };

  const bars = heat.data?.buckets ?? [];
  const max = Math.max(1, ...bars);
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#11133C] text-white">
      <span aria-hidden className="jp-vertical absolute top-[330px] right-1 z-[1] text-[10.5px] text-[#D6D0F9] opacity-70">上映会</span>
      <div className="relative h-[300px] overflow-hidden">
        <Img src={p?.anime.bannerUrl ?? p?.anime.coverUrl} className="absolute inset-0 h-full w-full saturate-[1.1]" />
        <div className="absolute inset-0 bg-[rgba(17,19,60,.45)]" />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[54px] font-bold tabular-nums" style={{ textShadow: '0 6px 24px rgba(17,19,60,.6)' }}>{timecode(pos)}</span>
          <span className="text-caption font-bold text-[#D6D0F9]">{base?.live ? 'Minuteur commun en cours' : p?.status === 'scheduled' ? 'Bientôt' : 'En pause'}</span>
        </div>
        {/* Danmaku */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-live="polite">
          {flying.map((d) => {
            const k = (pos - d.atSeconds) / 8;
            const big = /[!?]{2,}|SUGOI|NANI|KAWAII/i.test(d.text);
            return (
              <span
                key={d.id}
                className={cx('absolute left-0 whitespace-nowrap', big ? 'text-[21px] font-bold' : 'text-[15px] font-semibold', d.user.id === 'u-shin' && 'text-[#D6D0F9]')}
                style={{ top: 66 + lane(d.id) * 36, WebkitTextStroke: '.6px rgba(17,19,60,.6)', paintOrder: 'stroke fill', transform: `translateX(calc(100vw - ${k} * (100vw + 100%)))`, transition: 'transform .25s linear' }}
              >
                {d.text}
              </span>
            );
          })}
        </div>
        <div className="absolute inset-x-4 top-[max(env(safe-area-inset-top),16px)] flex items-center gap-2.5">
          <IconButton icon="arrow-left" label="Retour" href="/watch-party" variant="light" size={40} />
          {base?.live && <Pill tone="live" className="rounded-md">LIVE</Pill>}
          <p className="min-w-0 flex-1 truncate text-[13.5px] font-bold">{p?.title}</p>
          <span className="glass-light flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[12px] font-bold"><Icon name="users" size={14} />{p?.members ?? 0}</span>
        </div>
      </div>

      <div className="px-[18px] pt-3.5">
        <div className="flex h-9 items-end gap-0.5">
          {bars.map((v, i) => <span key={i} className="flex-1 rounded-[2px]" style={{ height: 6 + (v / max) * 30, background: v === max ? '#8443FF' : 'rgba(214,208,249,.35)' }} />)}
        </div>
        <div className="relative mt-2 h-1 rounded-full bg-white/15">
          <div className="h-full rounded-full bg-white" style={{ width: `${(pos / DURATION) * 100}%` }} />
          <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: `${(pos / DURATION) * 100}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-[11.5px] font-semibold text-[#D6D0F9]">
          <span>{timecode(pos)}</span>
          {heat.data?.peakAt != null && <span className="font-bold text-white">Pic Sugoi à {timecode(heat.data.peakAt)}</span>}
          <span>{timecode(DURATION)}</span>
        </div>
        {p?.isHost && (
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => host(base?.live ? 'pause' : p.status === 'scheduled' ? 'start' : 'resume')} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-pill bg-white/10 text-[13.5px] font-bold">
              <Icon name={base?.live ? 'pause' : 'play'} size={16} weight="fill" />{base?.live ? 'Pause pour tous' : 'Lancer pour tous'}
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 px-[18px] pt-4 pb-28">
        {recent.length === 0 && (
          <div className="flex items-center gap-3 text-body-sm text-[#D6D0F9]"><Kami mood="joie" size={56} animated={false} />Les réactions de tes nakama apparaîtront ici, au bon moment de l’épisode.</div>
        )}
        {recent.map((d) => (
          <div key={d.id} className="animate-enter flex items-start gap-2.5">
            <Avatar src={d.user.avatarUrl} size={32} />
            <div className="flex-1">
              <p className="text-[13px] font-bold">{d.user.displayName} <span className="font-semibold text-[#D6D0F9]">· à {timecode(d.atSeconds)}</span></p>
              <p className="mt-px text-[14px] font-medium text-[#E9E6FF]">{d.text}</p>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="fixed inset-x-0 bottom-0 mx-auto flex max-w-[640px] items-center gap-2 px-3 pb-[max(env(safe-area-inset-bottom),20px)]">
        <div className="glass-light flex h-[50px] min-w-0 flex-1 items-center rounded-pill px-4">
          <label htmlFor="dm" className="sr-only">Message</label>
          <input id="dm" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} placeholder="Réagis en direct…" className="min-w-0 flex-1 bg-transparent text-[14.5px] text-white outline-none placeholder:text-white/60" />
        </div>
        {(['sugoi', 'kawaii', 'nani'] as const).map((k) => (
          <button key={k} type="button" onClick={() => react(k)} aria-label={reactionMeta[k].label} className={cx('flex size-[50px] flex-none items-center justify-center rounded-full transition-transform active:scale-90', k === 'sugoi' ? 'bg-[#8443FF]' : k === 'kawaii' ? 'bg-[#D6D0F9] text-[#6A2EE6]' : 'bg-white/12')}>
            <Icon name={reactionMeta[k].icon} size={22} weight="fill" />
          </button>
        ))}
      </form>
    </div>
  );
}
