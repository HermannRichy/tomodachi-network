'use client';
import { useState } from 'react';
import { groupSeasons, useGrimoire, useMe, useWatchlist } from '@tomodachi/client';
import { leavesLabel, magicOf, magicTitle } from '@tomodachi/design-tokens';
import type { WatchlistItem } from '@tomodachi/types';
import { DrawCeremony, GrimoireBook, MagicScope } from '@/components/grimoire';
import { chapters, EntryCard, EntrySheet, ImportSheet, SeasonThread, YearCard, type Chapter } from '@/components/grimoire-list';
import { Icon } from '@/components/icon';
import { Tabs } from '@/components/tabs';
import { Empty, IconButton, JpMark, Skeleton } from '@/components/ui';

/** Le grimoire : couverture tirée à l'inscription, chapitres d'animes, « Mon année », import. */
export default function GrimoirePage() {
  const me = useMe();
  const view = useGrimoire();
  const list = useWatchlist();
  const [tab, setTab] = useState<Chapter>('watching');
  const [open, setOpen] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  // La cérémonie reste à l'écran jusqu'au bout, même une fois le grimoire tiré.
  const [ceremony, setCeremony] = useState(false);
  const g = me.data?.grimoire;

  if (me.isPending) return <div className="p-5"><Skeleton className="h-[420px] rounded-xl" /></div>;
  if (!g || ceremony) {
    return (
      <div className="px-6 pt-[max(env(safe-area-inset-top),24px)] lg:pt-8">
        <JpMark text="魔導書" />
        <DrawCeremony onStart={() => setCeremony(true)} onDone={() => setCeremony(false)} />
      </div>
    );
  }

  const items = list.data ?? [];
  const inTab = items.filter((w) => w.status === tab);
  const groups = groupSeasons(inTab);
  const counts = view.data?.counts;
  const selected = items.find((w) => w.anime.id === open) ?? null;
  const titleOf = (group: WatchlistItem[]) => group[0]!.anime.title.replace(/\s*[·:-]?\s*(saison|season)\s*\d+.*$/i, '');

  return (
    <MagicScope magic={g.magic} className="relative">
      <JpMark text="魔導書" />
      <header className="relative z-10 flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),20px)] lg:pt-6">
        <IconButton icon="arrow-left" label="Retour" href="/profil" />
        <p className="flex-1 text-center text-[15px] font-bold">Mon grimoire</p>
        <IconButton icon="plus" label="Ajouter des animes" onClick={() => setImporting(true)} />
      </header>

      <section className="px-5 pt-4 text-center">
        <GrimoireBook grimoire={g} name={me.data!.displayName} width={210} />
        <p className="font-display mt-7 text-[22px] leading-tight font-semibold">{magicTitle(g.magic)}</p>
        <p className="mt-1 text-body-sm font-semibold text-ink-muted">
          <span className="font-jp mr-1 text-magic-strong">{magicOf(g.magic)?.kanji}</span>
          {leavesLabel[g.leaves]}
        </p>
        <div className="mx-auto mt-4 flex max-w-[360px] justify-around">
          {chapters.slice(0, 3).map((c) => (
            <button key={c.id} type="button" onClick={() => setTab(c.id)} className="min-w-[88px] rounded-lg px-2 py-1.5 transition-colors hover:bg-magic-soft">
              <p className="font-display text-[20px] font-semibold">{counts?.[c.id] ?? '·'}</p>
              <p className="text-[12px] font-semibold text-ink-muted">{c.label}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="sticky top-0 z-20 mt-2 bg-background/90 px-5 pt-2 backdrop-blur-xl">
        <Tabs accent="magic" items={chapters.map((c) => ({ id: c.id, label: c.label, count: counts?.[c.id] }))} value={tab} onChange={setTab} />
      </div>

      <div className="px-4 pt-4">
        {list.isPending ? (
          <div className="flex flex-col gap-2.5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[112px] rounded-xl" />)}</div>
        ) : groups.length === 0 ? (
          <Empty
            mood={tab === 'dropped' ? 'dodo' : 'question'}
            title={tab === 'watching' ? 'Aucun anime en cours' : tab === 'completed' ? 'Aucune page écrite' : tab === 'planned' ? 'Rien à voir pour l’instant' : 'Rien d’abandonné'}
            text={tab === 'dropped' ? 'Tant mieux.' : 'Colle ta liste d’animes ou ajoute-les depuis Explorer.'}
            action={tab !== 'dropped' ? (
              <button type="button" onClick={() => setImporting(true)} className="magic-fill inline-flex h-12 items-center gap-2 rounded-pill px-6 text-[15px] font-bold">
                <Icon name="plus" size={19} weight="bold" />Ajouter des animes
              </button>
            ) : undefined}
          />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {groups.map((group) =>
              group.length > 1 ? (
                <SeasonThread key={group[0]!.franchiseId} title={titleOf(group)} count={group.length}>
                  {group.map((w, i) => <EntryCard key={w.anime.id} w={w} linked={i > 0} onOpen={() => setOpen(w.anime.id)} />)}
                </SeasonThread>
              ) : (
                <EntryCard key={group[0]!.anime.id} w={group[0]!} onOpen={() => setOpen(group[0]!.anime.id)} />
              ),
            )}
          </ul>
        )}
      </div>

      {view.data && (
        <div className="px-4 pt-6">
          <YearCard year={view.data.year} />
        </div>
      )}
      <div className="px-4 pt-3">
        <button type="button" onClick={() => setImporting(true)} className="glass flex w-full items-center gap-3 rounded-xl p-4 text-left">
          <span className="flex size-11 flex-none items-center justify-center rounded-md bg-magic-soft text-magic-strong"><Icon name="scroll" size={22} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Importer une liste</span>
            <span className="block text-caption text-ink-muted">Ton carnet, ta liste MyAnimeList ou tes notes : colle les titres.</span>
          </span>
          <Icon name="caret-right" size={18} className="text-ink-muted" />
        </button>
      </div>

      {selected && <EntrySheet key={selected.anime.id} w={selected} onClose={() => setOpen(null)} />}
      {importing && <ImportSheet onClose={() => setImporting(false)} />}
    </MagicScope>
  );
}
