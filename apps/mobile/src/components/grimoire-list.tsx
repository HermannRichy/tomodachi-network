// Grimoire (mobile) : cartes d'animes, fiche d'un anime, import d'une liste, « Mon année ».
import { seals, type SealId } from '@tomodachi/design-tokens';
import { useApi, useImportAnimes, useNextEpisode, useUpdateEntry } from '@tomodachi/client';
import type { GrimoireYear, ImportMatch, WatchlistItem } from '@tomodachi/types';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap, thump, success } from '@/lib/haptics';
import { useTokens } from '@/lib/theme';
import { MagicButton, MagicScope, ManaGauge, Seal, useMagic } from './grimoire';
import { Icon } from './icon';
import { Button, cx, Glass, IconButton, Img, Kami, T } from './ui';

export type Chapter = WatchlistItem['status'];
export const chapters: { id: Chapter; label: string; one: string }[] = [
  { id: 'watching', label: 'En cours', one: 'En cours' },
  { id: 'completed', label: 'Vus', one: 'Vu' },
  { id: 'planned', label: 'À voir', one: 'À voir' },
  { id: 'dropped', label: 'Abandonnés', one: 'Abandonné' },
];

const epLabel = (w: WatchlistItem) => (w.status === 'planned' && w.episode === 0 ? 'Pas encore commencé' : `Épisode ${w.episode}${w.anime.episodes ? ` sur ${w.anime.episodes}` : ''}`);

/** Carte d'un anime : affiche, titre, jauge de mana, sceaux, « +1 épisode ». */
export function EntryCard({ w, magic, onOpen }: { w: WatchlistItem; magic: string; onOpen: () => void }) {
  const next = useNextEpisode();
  const c = useMagic(magic);
  const [bump, setBump] = useState(0);
  return (
    <Glass className="flex-row items-center gap-3.5 p-3" radius={24}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Ouvrir ${w.anime.title}`} onPress={() => { tap(); onOpen(); }} className="flex-1 flex-row items-center gap-3.5">
        <Img src={w.anime.coverUrl} style={{ width: 64, height: 88, borderRadius: 14 }} />
        <View className="flex-1">
          <T weight="bold" numberOfLines={2}>{w.anime.title}</T>
          <T variant="caption" className="mt-0.5 text-ink-muted">{epLabel(w)}</T>
          {w.status !== 'planned' && <ManaGauge magic={magic} value={w.progress ?? (w.status === 'completed' ? 1 : 0)} className="mt-2" />}
          {w.seals.length > 0 && <View className="mt-1.5 flex-row gap-0.5">{w.seals.map((s) => <Seal key={s} id={s} size={24} />)}</View>}
        </View>
      </Pressable>
      {(w.status === 'watching' || w.status === 'planned') && (
        <Animated.View key={bump} entering={bump ? ZoomIn.springify() : undefined}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={w.status === 'planned' ? 'Commencer : épisode 1 vu' : 'Épisode suivant vu'}
            onPress={() => { thump(); setBump((b) => b + 1); next.mutate(w.anime.id); }}
            className="h-11 w-11 items-center justify-center rounded-full"
            style={{ backgroundColor: c.base, shadowColor: c.base, shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}
          >
            <Icon name="plus" size={20} weight="bold" color={c.on} />
          </Pressable>
        </Animated.View>
      )}
    </Glass>
  );
}

/** Saisons d'une même série dans un chapitre : reliées par un fil. */
export function SeasonThread({ title, count, magic, children }: { title: string; count: number; magic: string; children: ReactNode }) {
  const c = useMagic(magic);
  return (
    <View>
      <View className="mb-1.5 flex-row items-center gap-1.5 px-1">
        <Icon name="scroll" size={14} weight="fill" color={c.strong} />
        <T variant="overline" className="flex-shrink" numberOfLines={1} style={{ color: c.strong }}>{title}</T>
        <T variant="overline" className="text-ink-muted">· {count} saisons</T>
      </View>
      <View className="gap-1">
        <View style={{ position: 'absolute', left: -6, top: 16, bottom: 16, width: 3, borderRadius: 2, backgroundColor: c.base, opacity: 0.4 }} />
        {children}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ Feuille (panneau du bas) */

export function Sheet({ title, onClose, children, footer, magic }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; magic: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end">
        <Pressable accessibilityLabel="Fermer" onPress={onClose} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.4)' }} />
        <MagicScope magic={magic} className="max-h-[88%] rounded-t-[32px] bg-background">
          <View className="mt-2 h-1 w-10 self-center rounded-full bg-lilac" />
          <View className="flex-row items-center gap-3 px-5 pb-2 pt-3">
            <View className="flex-1">{title}</View>
            <IconButton icon="x" label="Fermer" variant="plain" onPress={onClose} />
          </View>
          <ScrollView className="px-5" contentContainerStyle={{ paddingBottom: 16 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {footer && <View className="border-t border-line px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>{footer}</View>}
        </MagicScope>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ChoiceRow<K extends string>({ items, value, onChange, magic }: { items: { id: K; label: string }[]; value: K; onChange: (k: K) => void; magic: string }) {
  const c = useMagic(magic);
  return (
    <View className="mt-2 flex-row gap-1.5">
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Pressable key={it.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); onChange(it.id); }} className={cx('h-11 flex-1 items-center justify-center rounded-pill', !on && 'border border-line bg-surface')} style={on ? { backgroundColor: c.base } : undefined}>
            <T weight="bold" className="text-[12.5px]" style={on ? { color: c.on } : undefined}>{it.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Fiche d'un anime du grimoire : épisode, chapitre, sceaux, note. */
export function EntrySheet({ w, magic, onClose }: { w: WatchlistItem; magic: string; onClose: () => void }) {
  const update = useUpdateEntry();
  const api = useApi();
  const qc = useQueryClient();
  const c = useMagic(magic);
  const t = useTokens();
  const [episode, setEpisode] = useState(w.episode);
  const [status, setStatus] = useState<Chapter>(w.status);
  const [picked, setPicked] = useState<SealId[]>(w.seals);
  const [note, setNote] = useState(w.note ?? '');
  const total = w.anime.episodes;
  const setEp = (n: number) => setEpisode(Math.max(0, total ? Math.min(total, n) : n));
  const toggle = (id: SealId) => { thump(); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); };
  const save = () => update.mutate({ id: w.anime.id, input: { status, episode, seals: picked, note: note.trim() || null } }, { onSuccess: () => { success(); onClose(); } });
  const remove = async () => {
    await api.removeEntry(w.anime.id);
    qc.setQueryData<WatchlistItem[]>(['watchlist'], (list) => list?.filter((x) => x.anime.id !== w.anime.id));
    void qc.invalidateQueries({ queryKey: ['grimoire'] });
    onClose();
  };
  return (
    <Sheet
      magic={magic}
      onClose={onClose}
      title={
        <View className="flex-row items-center gap-3">
          <Img src={w.anime.coverUrl} style={{ width: 40, height: 56, borderRadius: 10 }} />
          <View className="flex-1">
            <T variant="heading" numberOfLines={1}>{w.anime.title}</T>
            <Pressable onPress={() => { onClose(); router.push(`/anime/${w.anime.id}`); }}><T weight="bold" className="text-caption" style={{ color: c.strong }}>Voir la fiche de l’anime</T></Pressable>
          </View>
        </View>
      }
      footer={
        <View className="flex-row gap-2.5">
          <IconButton icon="trash" label="Retirer du grimoire" onPress={remove} />
          <MagicButton magic={magic} icon="check" onPress={save} disabled={update.isPending} className="flex-1">{update.isPending ? 'Enregistrement…' : 'Enregistrer'}</MagicButton>
        </View>
      }
    >
      <T variant="overline" className="mt-2 text-ink-muted">Progression</T>
      <View className="mt-2 flex-row items-center gap-3">
        <IconButton icon="arrow-left" label="Épisode précédent" variant="soft" onPress={() => setEp(episode - 1)} />
        <View className="flex-1 items-center">
          <View className="flex-row items-baseline">
            <TextInput
              accessibilityLabel="Épisode"
              keyboardType="number-pad"
              value={String(episode)}
              onChangeText={(v) => setEp(Number(v.replace(/\D/g, '')) || 0)}
              className="min-w-[40px] text-center font-display text-[26px] text-ink"
            />
            {total ? <T variant="title" className="text-[26px] text-ink-muted"> / {total}</T> : null}
          </View>
          <ManaGauge magic={magic} value={total ? episode / total : null} className="mt-2 w-full" />
        </View>
        <IconButton icon="arrow-right" label="Épisode suivant" variant="soft" onPress={() => setEp(episode + 1)} />
      </View>
      {total != null && episode < total && (
        <Pressable onPress={() => { setEp(total); setStatus('completed'); }} className="mt-2 self-start"><T weight="bold" className="text-caption" style={{ color: c.strong }}>Tout vu d’un coup</T></Pressable>
      )}

      <T variant="overline" className="mt-5 text-ink-muted">Chapitre</T>
      <ChoiceRow magic={magic} items={chapters.map((x) => ({ id: x.id, label: x.one }))} value={status} onChange={setStatus} />

      <T variant="overline" className="mt-5 text-ink-muted">Sceaux</T>
      <View className="mt-2 flex-row gap-2">
        {seals.map((s) => {
          const on = picked.includes(s.id);
          return (
            <Pressable key={s.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => toggle(s.id)} className="flex-1 items-center gap-1 rounded-lg p-2" style={on ? { backgroundColor: c.soft } : undefined}>
              <Animated.View key={`${s.id}-${on}`} entering={on ? ZoomIn.springify().damping(9) : undefined}><Seal id={s.id} size={50} off={!on} /></Animated.View>
              <T weight="bold" className="text-[12px]" style={{ color: on ? c.strong : t.inkMuted }}>{s.name}</T>
            </Pressable>
          );
        })}
      </View>

      <T variant="overline" className="mt-5 text-ink-muted">Note</T>
      <TextInput
        value={note}
        onChangeText={setNote}
        maxLength={280}
        multiline
        placeholder="Une scène, une réplique, ce qu’il t’a laissé…"
        placeholderTextColor={t.inkMuted}
        className="mt-2 min-h-[88px] rounded-lg border border-line bg-surface px-4 py-3 font-text text-[15px] text-ink"
        style={{ textAlignVertical: 'top' }}
      />
      <T variant="caption" className="mt-1 text-right text-ink-muted">{note.length} / 280</T>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Import */

const confidenceLabel = { sure: 'Reconnu', unsure: 'À vérifier', none: 'Introuvable' } as const;

export function ImportSheet({ magic, onClose }: { magic: string; onClose: () => void }) {
  const api = useApi();
  const importer = useImportAnimes();
  const c = useMagic(magic);
  const t = useTokens();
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
  const add = () => importer.mutate(picked.map((r) => ({ animeId: r.pick!, status })), { onSuccess: (r) => { success(); setDone(r); }, onError: (e) => setError(e.message) });
  const setPick = (i: number, id: string | null) => setRows((rs) => rs!.map((r, j) => (j === i ? { ...r, pick: id } : r)));

  if (done) {
    return (
      <Sheet magic={magic} onClose={onClose} title={<T variant="heading">Import terminé</T>} footer={<MagicButton magic={magic} onPress={onClose}>Voir mon grimoire</MagicButton>}>
        <View className="items-center py-6">
          <Kami mood="joie" size={120} />
          <T variant="title" className="mt-3">{done.added} anime{done.added > 1 ? 's' : ''} ajouté{done.added > 1 ? 's' : ''}</T>
          <T variant="body-sm" className="mt-1 text-center text-ink-muted">Ils sont rangés dans le chapitre « {chapters.find((x) => x.id === status)!.label} ».</T>
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet
      magic={magic}
      onClose={onClose}
      title={<T variant="heading">{rows ? 'Vérifie ta liste' : 'Ajouter des animes'}</T>}
      footer={
        rows ? (
          <View className="flex-row gap-2.5">
            <Button variant="glass" onPress={() => setRows(null)}>Modifier</Button>
            <MagicButton magic={magic} className="flex-1" disabled={!picked.length || importer.isPending} onPress={add}>
              {importer.isPending ? 'Ajout…' : picked.length ? `Ajouter ${picked.length} anime${picked.length > 1 ? 's' : ''}` : 'Rien à ajouter'}
            </MagicButton>
          </View>
        ) : (
          <MagicButton magic={magic} icon="magnifying-glass" disabled={!text.trim() || busy} onPress={search}>{busy ? 'Kami-sama feuillette le catalogue…' : 'Chercher ces animes'}</MagicButton>
        )
      }
    >
      {!rows ? (
        <>
          <T variant="body-sm" className="text-ink-muted">Colle ta liste, un titre par ligne. Les numéros et les tirets sont ignorés, les fautes et les saisons aussi bien reconnues que possible. 60 titres à la fois.</T>
          <TextInput
            accessibilityLabel="Liste d’animes"
            value={text}
            onChangeText={setText}
            multiline
            placeholder={'Psyren\nGurren Lagann\nOverlord saison 2\n…'}
            placeholderTextColor={t.inkMuted}
            className="mt-3 min-h-[200px] rounded-lg border border-line bg-surface px-4 py-3 font-text text-[15px] text-ink"
            style={{ textAlignVertical: 'top' }}
          />
          <T variant="overline" className="mt-4 text-ink-muted">Ranger dans</T>
          <ChoiceRow magic={magic} items={[{ id: 'completed' as Chapter, label: 'Je les ai vus' }, { id: 'watching' as Chapter, label: 'Je les regarde' }, { id: 'planned' as Chapter, label: 'À voir' }]} value={status} onChange={setStatus} />
        </>
      ) : (
        <View className="gap-2">
          {rows.map((r, i) => {
            const shown = r.match ? [r.match, ...r.alternatives] : [];
            const current = shown.find((a) => a.id === r.pick) ?? r.match;
            return (
              <View key={r.line} className="rounded-lg border border-line bg-surface p-3" style={{ opacity: r.pick || r.owned ? 1 : 0.75 }}>
                <View className="flex-row items-center gap-3">
                  <Img src={current?.coverUrl} style={{ width: 40, height: 56, borderRadius: 10 }} />
                  <View className="flex-1">
                    <T weight="bold" numberOfLines={1} className="text-[14px]">{current?.title ?? r.line}</T>
                    <T variant="caption" numberOfLines={1} className="text-ink-muted">« {r.line} »{current?.year ? ` · ${current.year}` : ''}</T>
                  </View>
                  {r.owned ? (
                    <T weight="bold" className="text-caption text-ink-muted">Déjà là</T>
                  ) : r.match ? (
                    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!r.pick }} accessibilityLabel={`Ajouter ${current?.title}`} onPress={() => { tap(); setPick(i, r.pick ? null : (current?.id ?? null)); }} className="h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: r.pick ? c.base : t.primarySoft }}>
                      <Icon name={r.pick ? 'check' : 'plus'} size={18} weight="bold" color={r.pick ? c.on : t.inkMuted} />
                    </Pressable>
                  ) : null}
                </View>
                {!r.owned && (
                  <View className="mt-2 flex-row flex-wrap items-center gap-1.5">
                    <View className="rounded-pill px-2 py-0.5" style={{ backgroundColor: r.confidence === 'sure' ? c.soft : t.primarySoft }}>
                      <T weight="bold" className="text-[11.5px]" style={{ color: r.confidence === 'sure' ? c.strong : t.inkMuted }}>{confidenceLabel[r.confidence]}</T>
                    </View>
                    {r.confidence !== 'sure' && r.alternatives.length > 0 && (
                      <>
                        <T variant="caption" className="text-ink-muted">Plutôt :</T>
                        {shown.filter((a) => a.id !== current?.id).map((a) => (
                          <Pressable key={a.id} onPress={() => { tap(); setPick(i, a.id); }} className="max-w-[200px] rounded-pill border border-line bg-background px-2.5 py-1">
                            <T weight="bold" numberOfLines={1} className="text-[12px]">{a.title}</T>
                          </Pressable>
                        ))}
                      </>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
      {error && <T weight="semibold" className="mt-3 text-caption text-danger">{error}</T>}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Mon année */

export function YearCard({ year, magic }: { year: GrimoireYear; magic: string }) {
  const c = useMagic(magic);
  const top = seals.map((s) => ({ ...s, n: year.seals[s.id] })).filter((s) => s.n > 0).sort((a, b) => b.n - a.n);
  return (
    <View className="overflow-hidden rounded-xl bg-night p-5">
      <View style={{ position: 'absolute', top: -70, right: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: c.base, opacity: 0.35 }} />
      <T variant="display" className="absolute bottom-1 right-4 text-[64px] leading-[70px] text-white/5">{year.year}</T>
      <T variant="overline" className="text-white/70">Mon année {year.year}</T>
      <View className="mt-3 flex-row gap-3">
        {([[year.episodes, 'épisodes vus'], [year.completed, 'animes terminés'], [year.activeWeeks, 'semaines actives']] as const).map(([v, l]) => (
          <View key={l} className="flex-1">
            <T variant="title" className="text-[24px] leading-[28px] text-white">{v}</T>
            <T weight="semibold" className="mt-1 text-[12px] leading-[15px] text-white/70">{l}</T>
          </View>
        ))}
      </View>
      {top.length > 0 && (
        <View className="mt-4 flex-row flex-wrap gap-2 border-t border-white/10 pt-3">
          {top.map((s) => (
            <View key={s.id} className="flex-row items-center gap-1 rounded-pill bg-white/10 py-0.5 pl-0.5 pr-2.5">
              <Seal id={s.id} size={26} />
              <T weight="bold" className="text-[12.5px] text-white">{s.n} {s.name}</T>
            </View>
          ))}
        </View>
      )}
      <T variant="caption" className="mt-3 text-white/60">Fin décembre, Kami-sama remet les esprits élémentaires aux otakus les plus assidus.</T>
    </View>
  );
}
