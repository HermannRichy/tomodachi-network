'use client';
// Grimoire : cartes d'animes, fiche d'un anime (épisode, chapitre, sceaux, note), import d'une liste, « Mon année ».
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { seals, type SealId } from '@tomodachi/design-tokens';
import { useApi, useImportAnimes, useNextEpisode, useUpdateEntry } from '@tomodachi/client';
import type { GrimoireYear, ImportMatch, WatchlistItem } from '@tomodachi/types';
import { buzz } from '@/lib/haptics';
import { ManaGauge, Seal } from './grimoire';
import { Icon } from './icon';
import { Button, cx, IconButton, Img, Kami } from './ui';

export type Chapter = WatchlistItem['status'];
export const chapters: { id: Chapter; label: string; one: string; jp: string }[] = [
  { id: 'watching', label: 'En cours', one: 'En cours', jp: '進行中' },
  { id: 'completed', label: 'Vus', one: 'Vu', jp: '読了' },
  { id: 'planned', label: 'À voir', one: 'À voir', jp: '予定' },
  { id: 'dropped', label: 'Abandonnés', one: 'Abandonné', jp: '中断' },
];

const epLabel = (w: WatchlistItem) => (w.status === 'planned' && w.episode === 0 ? 'Pas encore commencé' : `Épisode ${w.episode}${w.anime.episodes ? ` sur ${w.anime.episodes}` : ''}`);

/** Carte d'un anime : affiche, titre, jauge de mana, sceaux, « +1 épisode ». */
export function EntryCard({ w, onOpen, linked }: { w: WatchlistItem; onOpen: () => void; linked?: boolean }) {
  const next = useNextEpisode();
  const [bump, setBump] = useState(0);
  const plus = () => {
    buzz(12);
    setBump((b) => b + 1);
    next.mutate(w.anime.id);
  };
  return (
    <li className={cx('glass relative flex items-center gap-3.5 rounded-xl p-3', linked && 'rounded-t-md')}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3.5 text-left" aria-label={`Ouvrir ${w.anime.title}`}>
        <Img src={w.anime.coverUrl} className="h-[88px] w-[64px] flex-none rounded-md" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 leading-snug font-bold">{w.anime.title}</span>
          <span className="mt-0.5 block text-caption text-ink-muted">{epLabel(w)}</span>
          {w.status !== 'planned' && <ManaGauge value={w.progress ?? (w.status === 'completed' ? 1 : 0)} className="mt-2" />}
          {w.seals.length > 0 && (
            <span className="mt-1.5 flex gap-0.5">{w.seals.map((s) => <Seal key={s} id={s} size={24} />)}</span>
          )}
        </span>
      </button>
      {(w.status === 'watching' || w.status === 'planned') && (
        <button
          key={bump}
          type="button"
          onClick={plus}
          aria-label={w.status === 'planned' ? 'Commencer : épisode 1 vu' : 'Épisode suivant vu'}
          className={cx('magic-fill flex size-11 flex-none items-center justify-center rounded-full transition-transform active:scale-90', bump > 0 && 'animate-pop')}
        >
          <Icon name="plus" size={20} weight="bold" />
        </button>
      )}
    </li>
  );
}

/** Saisons d'une même série dans un chapitre : reliées par un fil. */
export function SeasonThread({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <li className="flex flex-col">
      <p className="mb-1.5 flex items-center gap-1.5 px-1 text-overline tracking-[.06em] text-magic-strong uppercase">
        <Icon name="scroll" size={14} weight="fill" />
        <span className="truncate">{title}</span>
        <span className="text-ink-muted">· {count} saisons</span>
      </p>
      <ul className="relative flex flex-col gap-1 before:absolute before:top-4 before:bottom-4 before:left-[-6px] before:w-[3px] before:rounded-full before:bg-magic/40">{children}</ul>
    </li>
  );
}

/* ------------------------------------------------------------------ Feuille (panneau du bas) */

export function Sheet({ title, onClose, children, footer }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center" role="dialog" aria-modal aria-label={typeof title === 'string' ? title : undefined}>
      <button type="button" aria-label="Fermer" onClick={onClose} className="animate-fade absolute inset-0 bg-[var(--scrim)] backdrop-blur-sm" />
      <div className="animate-enter relative flex max-h-[88dvh] w-full max-w-[560px] flex-col rounded-t-[32px] bg-background shadow-[0_-20px_60px_rgba(17,19,60,.25)] lg:rounded-2xl">
        <div className="flex items-center gap-3 px-5 pt-4 pb-2">
          <span aria-hidden className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-lilac lg:hidden" />
          <div className="min-w-0 flex-1 pt-2">{title}</div>
          <IconButton icon="x" label="Fermer" onClick={onClose} variant="plain" />
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="border-t border-line px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">{footer}</div>}
      </div>
    </div>
  );
}

/** Fiche d'un anime du grimoire. */
export function EntrySheet({ w, onClose }: { w: WatchlistItem; onClose: () => void }) {
  const update = useUpdateEntry();
  const api = useApi();
  const qc = useQueryClient();
  const [episode, setEpisode] = useState(w.episode);
  const [status, setStatus] = useState<Chapter>(w.status);
  const [picked, setPicked] = useState<SealId[]>(w.seals);
  const [pressed, setPressed] = useState<SealId | null>(null);
  const [note, setNote] = useState(w.note ?? '');
  const total = w.anime.episodes;
  const setEp = (n: number) => setEpisode(Math.max(0, total ? Math.min(total, n) : n));
  const toggleSeal = (id: SealId) => {
    buzz(picked.includes(id) ? 8 : [12, 30, 20]);
    setPressed(picked.includes(id) ? null : id);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  const save = () => {
    update.mutate({ id: w.anime.id, input: { status, episode, seals: picked, note: note.trim() || null } }, { onSuccess: onClose });
  };
  const remove = async () => {
    await api.removeEntry(w.anime.id);
    qc.setQueryData<WatchlistItem[]>(['watchlist'], (list) => list?.filter((x) => x.anime.id !== w.anime.id));
    void qc.invalidateQueries({ queryKey: ['grimoire'] });
    onClose();
  };
  return (
    <Sheet
      onClose={onClose}
      title={
        <div className="flex items-center gap-3">
          <Img src={w.anime.coverUrl} className="h-14 w-10 flex-none rounded-sm" />
          <div className="min-w-0">
            <p className="font-display truncate text-[16px] font-semibold">{w.anime.title}</p>
            <Link href={`/anime/${w.anime.id}`} className="text-caption font-bold text-magic-strong">Voir la fiche de l’anime</Link>
          </div>
        </div>
      }
      footer={
        <div className="flex gap-2.5">
          <Button variant="glass" icon="trash" iconWeight="regular" onClick={remove} aria-label="Retirer du grimoire" />
          <button type="button" onClick={save} disabled={update.isPending} className="magic-fill flex h-12 flex-1 items-center justify-center gap-2 rounded-pill text-[15px] font-bold transition-transform active:scale-[.97] disabled:opacity-60">
            <Icon name="check" size={19} weight="bold" />
            {update.isPending ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      }
    >
      <p className="mt-2 text-overline tracking-[.08em] text-ink-muted uppercase">Progression</p>
      <div className="mt-2 flex items-center gap-3">
        <IconButton icon="arrow-left" label="Épisode précédent" onClick={() => setEp(episode - 1)} variant="soft" />
        <div className="min-w-0 flex-1 text-center">
          <label className="sr-only" htmlFor="ep">Épisode</label>
          <p className="font-display text-[26px] leading-none font-semibold">
            <input id="ep" inputMode="numeric" value={episode} onChange={(e) => setEp(Number(e.target.value.replace(/\D/g, '')) || 0)} className="w-[3ch] bg-transparent text-center outline-none" />
            {total ? <span className="text-ink-muted"> / {total}</span> : null}
          </p>
          <ManaGauge value={total ? episode / total : null} className="mt-2.5" />
        </div>
        <IconButton icon="arrow-right" label="Épisode suivant" onClick={() => setEp(episode + 1)} variant="soft" />
      </div>
      {total != null && episode < total && (
        <button type="button" onClick={() => { setEp(total); setStatus('completed'); }} className="mt-2 text-caption font-bold text-magic-strong">Tout vu d’un coup</button>
      )}

      <p className="mt-5 text-overline tracking-[.08em] text-ink-muted uppercase">Chapitre</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {chapters.map((c) => (
          <button key={c.id} type="button" aria-pressed={status === c.id} onClick={() => setStatus(c.id)} className={cx('h-11 rounded-pill text-[13px] font-bold transition-colors', status === c.id ? 'magic-fill' : 'glass')}>
            {c.one}
          </button>
        ))}
      </div>

      <p className="mt-5 text-overline tracking-[.08em] text-ink-muted uppercase">Sceaux</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {seals.map((s) => {
          const on = picked.includes(s.id);
          return (
            <button key={s.id} type="button" aria-pressed={on} onClick={() => toggleSeal(s.id)} className={cx('flex flex-col items-center gap-1 rounded-lg p-2 transition-colors', on ? 'bg-magic-soft' : 'hover:bg-primary-soft/50')}>
              <Seal key={`${s.id}-${on}`} id={s.id} size={52} off={!on} pressed={on && pressed === s.id} />
              <span className={cx('text-[12px] font-bold', on ? 'text-magic-strong' : 'text-ink-muted')}>{s.name}</span>
            </button>
          );
        })}
      </div>

      <label htmlFor="note" className="mt-5 block text-overline tracking-[.08em] text-ink-muted uppercase">Note</label>
      <textarea
        id="note"
        value={note}
        maxLength={280}
        rows={3}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Une scène, une réplique, ce qu’il t’a laissé…"
        className="glass mt-2 w-full resize-none rounded-lg px-4 py-3 text-[15px] font-medium outline-none placeholder:text-ink-muted/70 focus:ring-2 focus:ring-magic"
      />
      <p className="text-right text-caption text-ink-muted">{note.length} / 280</p>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Import */

const confidenceLabel = { sure: 'Reconnu', unsure: 'À vérifier', none: 'Introuvable' } as const;

/** Importer une liste : coller des titres, vérifier ce que le catalogue a reconnu, ajouter. */
export function ImportSheet({ onClose }: { onClose: () => void }) {
  const api = useApi();
  const importer = useImportAnimes();
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Chapter>('completed');
  const [rows, setRows] = useState<(ImportMatch & { pick: string | null })[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ added: number } | null>(null);

  const search = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.importMatch(text);
      setRows(res.map((r) => ({ ...r, pick: r.confidence === 'sure' && !r.owned ? r.match!.id : null })));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Le catalogue ne répond pas. Réessaie.');
    } finally {
      setBusy(false);
    }
  };
  const picked = (rows ?? []).filter((r) => r.pick);
  const add = () =>
    importer.mutate(picked.map((r) => ({ animeId: r.pick!, status })), {
      onSuccess: (r) => { buzz([20, 50, 30]); setDone(r); },
      onError: (e) => setError(e.message),
    });
  const setPick = (i: number, id: string | null) => setRows((rs) => rs!.map((r, j) => (j === i ? { ...r, pick: id } : r)));

  if (done) {
    return (
      <Sheet title={<p className="font-display text-[18px] font-semibold">Import terminé</p>} onClose={onClose} footer={<button type="button" onClick={onClose} className="magic-fill flex h-12 w-full items-center justify-center rounded-pill text-[15px] font-bold">Voir mon grimoire</button>}>
        <div className="flex flex-col items-center py-6 text-center">
          <Kami mood="joie" size={120} />
          <p className="font-display mt-3 text-title">{done.added} anime{done.added > 1 ? 's' : ''} ajouté{done.added > 1 ? 's' : ''}</p>
          <p className="mt-1 text-body-sm text-ink-muted">Ils sont rangés dans le chapitre « {chapters.find((c) => c.id === status)!.label} ».</p>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet
      title={<p className="font-display text-[18px] font-semibold">{rows ? 'Vérifie ta liste' : 'Ajouter des animes'}</p>}
      onClose={onClose}
      footer={
        rows ? (
          <div className="flex gap-2.5">
            <Button variant="glass" onClick={() => setRows(null)}>Modifier</Button>
            <button type="button" disabled={!picked.length || importer.isPending} onClick={add} className="magic-fill flex h-12 flex-1 items-center justify-center rounded-pill text-[15px] font-bold disabled:opacity-50">
              {importer.isPending ? 'Ajout…' : picked.length ? `Ajouter ${picked.length} anime${picked.length > 1 ? 's' : ''}` : 'Rien à ajouter'}
            </button>
          </div>
        ) : (
          <button type="button" disabled={!text.trim() || busy} onClick={search} className="magic-fill flex h-12 w-full items-center justify-center gap-2 rounded-pill text-[15px] font-bold disabled:opacity-50">
            <Icon name="magnifying-glass" size={19} weight="bold" />
            {busy ? 'Kami-sama feuillette le catalogue…' : 'Chercher ces animes'}
          </button>
        )
      }
    >
      {!rows ? (
        <>
          <p className="text-body-sm text-ink-muted">Colle ta liste, un titre par ligne. Les numéros et les tirets sont ignorés, les fautes et les saisons aussi bien reconnues que possible. 60 titres à la fois.</p>
          <label htmlFor="liste" className="sr-only">Liste d’animes</label>
          <textarea
            id="liste"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={9}
            placeholder={'Psyren\nGurren Lagann\nOverlord saison 2\n…'}
            className="glass mt-3 w-full resize-none rounded-lg px-4 py-3 text-[15px] leading-relaxed font-medium outline-none placeholder:text-ink-muted/60 focus:ring-2 focus:ring-magic"
          />
          <p className="mt-4 text-overline tracking-[.08em] text-ink-muted uppercase">Ranger dans</p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {chapters.slice(0, 3).map((c) => (
              <button key={c.id} type="button" aria-pressed={status === c.id} onClick={() => setStatus(c.id)} className={cx('h-11 rounded-pill text-[13px] font-bold', status === c.id ? 'magic-fill' : 'glass')}>
                {c.id === 'completed' ? 'Je les ai vus' : c.id === 'watching' ? 'Je les regarde' : 'À voir'}
              </button>
            ))}
          </div>
        </>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r, i) => {
            const shown = r.match ? [r.match, ...r.alternatives] : [];
            const current = shown.find((a) => a.id === r.pick) ?? r.match;
            return (
              <li key={r.line} className={cx('glass rounded-lg p-3', !r.pick && 'opacity-75')}>
                <div className="flex items-center gap-3">
                  <Img src={current?.coverUrl} className="h-14 w-10 flex-none rounded-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold">{current?.title ?? r.line}</p>
                    <p className="truncate text-caption text-ink-muted">« {r.line} »{current?.year ? ` · ${current.year}` : ''}</p>
                  </div>
                  {r.owned ? (
                    <span className="text-caption font-bold text-ink-muted">Déjà là</span>
                  ) : r.match ? (
                    <button type="button" role="checkbox" aria-checked={!!r.pick} aria-label={`Ajouter ${current?.title}`} onClick={() => setPick(i, r.pick ? null : (current?.id ?? null))} className={cx('flex size-11 flex-none items-center justify-center rounded-full', r.pick ? 'magic-fill' : 'glass text-ink-muted')}>
                      <Icon name={r.pick ? 'check' : 'plus'} size={18} weight="bold" />
                    </button>
                  ) : null}
                </div>
                {!r.owned && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className={cx('rounded-pill px-2 py-0.5 text-[11.5px] font-bold', r.confidence === 'sure' ? 'bg-magic-soft text-magic-strong' : 'bg-primary-soft text-ink-muted')}>{confidenceLabel[r.confidence]}</span>
                    {r.confidence !== 'sure' && r.alternatives.length > 0 && (
                      <>
                        <span className="text-caption text-ink-muted">Plutôt :</span>
                        {shown.filter((a) => a.id !== current?.id).map((a) => (
                          <button key={a.id} type="button" onClick={() => setPick(i, a.id)} className="glass max-w-[200px] truncate rounded-pill px-2.5 py-1 text-[12px] font-bold">{a.title}</button>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {error && <p className="mt-3 text-caption font-semibold text-danger">{error}</p>}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Mon année */

export function YearCard({ year }: { year: GrimoireYear }) {
  const stats = [
    [year.episodes, 'épisodes vus'],
    [year.completed, 'animes terminés'],
    [year.activeWeeks, 'semaines actives'],
  ] as const;
  const top = seals.map((s) => ({ ...s, n: year.seals[s.id] })).filter((s) => s.n > 0).sort((a, b) => b.n - a.n);
  return (
    <section className="relative overflow-hidden rounded-xl bg-night p-5 text-on-night">
      <span aria-hidden className="absolute -top-16 -right-10 size-48 rounded-full blur-3xl" style={{ background: 'color-mix(in srgb, var(--tomo-magic) 55%, transparent)' }} />
      <span aria-hidden className="font-display absolute right-4 bottom-2 text-[64px] leading-none font-semibold text-white/[.06]">{year.year}</span>
      <p className="relative text-overline tracking-[.1em] text-white/70 uppercase">Mon année {year.year}</p>
      <div className="relative mt-3 grid grid-cols-3 gap-3">
        {stats.map(([v, l]) => (
          <div key={l}>
            <p className="font-display text-[24px] leading-none font-semibold">{v}</p>
            <p className="mt-1 text-[12px] leading-tight font-semibold text-white/70">{l}</p>
          </div>
        ))}
      </div>
      {top.length > 0 && (
        <div className="relative mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
          {top.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1 rounded-pill bg-white/10 py-0.5 pr-2.5 pl-0.5 text-[12.5px] font-bold">
              <Seal id={s.id} size={26} />
              {s.n} {s.name}
            </span>
          ))}
        </div>
      )}
      <p className="relative mt-3 text-caption text-white/60">Fin décembre, Kami-sama remet les esprits élémentaires aux otakus les plus assidus.</p>
    </section>
  );
}
