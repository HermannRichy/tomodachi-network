import { groupSeasons, useGrimoire, useMe, useWatchlist } from '@tomodachi/client';
import { leavesLabel, magicOf, magicTitle } from '@tomodachi/design-tokens';
import type { WatchlistItem } from '@tomodachi/types';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '@/components/glass';
import { DrawCeremony, GrimoireBook, MagicButton, MagicScope, useMagic } from '@/components/grimoire';
import { chapters, EntryCard, EntrySheet, ImportSheet, SeasonThread, YearCard, type Chapter } from '@/components/grimoire-list';
import { Icon } from '@/components/icon';
import { Empty, Glass, IconButton, JpMark, Skeleton, T, Tabs } from '@/components/ui';

/** Le grimoire : couverture tirée à l'inscription, chapitres d'animes, « Mon année », import. */
export default function Grimoire() {
  const me = useMe();
  const view = useGrimoire();
  const list = useWatchlist();
  const [tab, setTab] = useState<Chapter>('watching');
  const [open, setOpen] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  // La cérémonie reste à l'écran jusqu'au bout, même une fois le grimoire tiré.
  const [ceremony, setCeremony] = useState(false);
  const g = me.data?.grimoire;
  const c = useMagic(g?.magic);

  if (me.isPending) return <Screen><Skeleton className="m-5 h-[420px] rounded-xl" /></Screen>;
  if (!g || ceremony) {
    return (
      <Screen>
        <JpMark text="魔導書" />
        <View className="px-6 pt-16"><DrawCeremony onStart={() => setCeremony(true)} onDone={() => setCeremony(false)} /></View>
      </Screen>
    );
  }
  const items = list.data ?? [];
  const groups = groupSeasons(items.filter((w) => w.status === tab));
  const counts = view.data?.counts;
  const selected = items.find((w) => w.anime.id === open) ?? null;
  const titleOf = (group: WatchlistItem[]) => group[0]!.anime.title.replace(/\s*[·:-]?\s*(saison|season)\s*\d+.*$/i, '');

  return (
    <Screen onRefresh={() => Promise.all([list.refetch(), view.refetch()])}>
      <MagicScope magic={g.magic}>
        <JpMark text="魔導書" />
        <View className="flex-row items-center gap-3 px-5 pt-14">
          <IconButton icon="arrow-left" label="Retour" href="/profil" />
          <T weight="bold" className="flex-1 text-center text-[15px]">Mon grimoire</T>
          <IconButton icon="plus" label="Ajouter des animes" onPress={() => setImporting(true)} />
        </View>

        <View className="items-center px-5 pt-6">
          <GrimoireBook grimoire={g} name={me.data!.displayName} width={200} />
          <T variant="title" className="mt-7 text-center text-[22px] leading-[28px]">{magicTitle(g.magic)}</T>
          <T weight="semibold" className="mt-1 text-body-sm text-ink-muted">
            <T variant="jp" style={{ color: c.strong }}>{magicOf(g.magic)?.kanji} </T>{leavesLabel[g.leaves]}
          </T>
          <View className="mt-4 w-full max-w-[360px] flex-row justify-around">
            {chapters.slice(0, 3).map((x) => (
              <Pressable key={x.id} onPress={() => setTab(x.id)} className="min-w-[88px] items-center rounded-lg px-2 py-1.5">
                <T variant="title" className="text-[20px] leading-[26px]">{counts?.[x.id] ?? '·'}</T>
                <T weight="semibold" className="text-[12px] text-ink-muted">{x.label}</T>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="px-5 pt-4">
          <Tabs accent="magic" items={chapters.map((x) => ({ id: x.id, label: x.label, count: counts?.[x.id] }))} value={tab} onChange={setTab} />
        </View>

        <View className="gap-2.5 px-4 pt-4">
          {list.isPending ? (
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-[112px] rounded-xl" />)
          ) : groups.length === 0 ? (
            <Empty
              mood={tab === 'dropped' ? 'dodo' : 'question'}
              title={tab === 'watching' ? 'Aucun anime en cours' : tab === 'completed' ? 'Aucune page écrite' : tab === 'planned' ? 'Rien à voir pour l’instant' : 'Rien d’abandonné'}
              text={tab === 'dropped' ? 'Tant mieux.' : 'Colle ta liste d’animes ou ajoute-les depuis Explorer.'}
              action={tab !== 'dropped' ? <MagicButton magic={g.magic} icon="plus" onPress={() => setImporting(true)}>Ajouter des animes</MagicButton> : undefined}
            />
          ) : (
            groups.map((group) =>
              group.length > 1 ? (
                <SeasonThread key={group[0]!.franchiseId} title={titleOf(group)} count={group.length} magic={g.magic}>
                  {group.map((w) => <EntryCard key={w.anime.id} w={w} magic={g.magic} onOpen={() => setOpen(w.anime.id)} />)}
                </SeasonThread>
              ) : (
                <EntryCard key={group[0]!.anime.id} w={group[0]!} magic={g.magic} onOpen={() => setOpen(group[0]!.anime.id)} />
              ),
            )
          )}
        </View>

        {view.data && <View className="px-4 pt-6"><YearCard year={view.data.year} magic={g.magic} /></View>}
        <View className="px-4 pt-3">
          <Pressable accessibilityRole="button" onPress={() => setImporting(true)}>
            <Glass className="flex-row items-center gap-3 p-4" radius={24}>
              <View className="h-11 w-11 items-center justify-center rounded-md" style={{ backgroundColor: c.soft }}><Icon name="scroll" size={22} color={c.strong} /></View>
              <View className="flex-1">
                <T weight="bold">Importer une liste</T>
                <T variant="caption" className="text-ink-muted">Ton carnet, ta liste MyAnimeList ou tes notes : colle les titres.</T>
              </View>
              <Icon name="caret-right" size={18} className="text-ink-muted" />
            </Glass>
          </Pressable>
        </View>
      </MagicScope>
      {selected && <EntrySheet key={selected.anime.id} w={selected} magic={g.magic} onClose={() => setOpen(null)} />}
      {importing && <ImportSheet magic={g.magic} onClose={() => setImporting(false)} />}
    </Screen>
  );
}
