'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { detectSpoilerEpisode, useApi, useCreatePost, useMe, useTrendingAnimes } from '@tomodachi/client';
import { Icon } from '@/components/icon';
import { Tabs } from '@/components/tabs';
import { Avatar, Button, Card, Chip, cx, IconButton, JpMark, Kami } from '@/components/ui';
import { uploadImage } from '@/lib/upload';

type Mode = 'post' | 'versus';
type Pick = { file: File; url: string };

function Composer() {
  const params = useSearchParams();
  const router = useRouter();
  const api = useApi();
  const me = useMe();
  const animes = useTrendingAnimes();
  const create = useCreatePost();
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'versus' ? 'versus' : 'post');
  const [text, setText] = useState('');
  const [anime, setAnime] = useState<string | null>(params.get('anime'));
  const [images, setImages] = useState<Pick[]>([]);
  const [manga, setManga] = useState(true);
  const [visibility, setVisibility] = useState<'public' | 'nakama' | 'guild'>('public');
  const [spoilerChoice, setSpoilerChoice] = useState<'auto' | 'yes' | 'no'>('auto');
  const [episode, setEpisode] = useState<number | null>(null);
  const [vs, setVs] = useState({ left: '', leftSub: '', right: '', rightSub: '', hours: 48 });
  const [vsImg, setVsImg] = useState<{ left?: Pick; right?: Pick }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const detected = useMemo(() => detectSpoilerEpisode(text), [text]);
  const spoilerEp = episode ?? detected;
  const askSpoiler = detected != null && spoilerChoice === 'auto';
  const isSpoiler = spoilerChoice === 'yes' && spoilerEp != null;

  const add = (files: FileList | null) => {
    if (!files) return;
    const next = [...images, ...Array.from(files).slice(0, 4 - images.length).map((file) => ({ file, url: URL.createObjectURL(file) }))];
    setImages(next);
  };
  const canPublish = text.trim().length > 0 && (mode === 'post' || (vs.left.trim() && vs.right.trim())) && !busy && !(isSpoiler && !anime);

  const publish = async () => {
    setError(null);
    setBusy(true);
    try {
      const mediaIds = mode === 'post' ? await Promise.all(images.map((i) => uploadImage(api, i.file))) : [];
      const leftId = vsImg.left ? await uploadImage(api, vsImg.left.file) : undefined;
      const rightId = vsImg.right ? await uploadImage(api, vsImg.right.file) : undefined;
      await create.mutateAsync({
        text: text.trim(),
        mediaIds,
        animeIds: anime ? [anime] : [],
        hashtags: [],
        visibility,
        layout: mode === 'post' && images.length >= 2 && manga ? 'manga' : 'grid',
        spoiler: isSpoiler && anime ? { animeId: anime, episode: spoilerEp! } : null,
        versus: mode === 'versus' ? { left: { label: vs.left.trim(), sub: vs.leftSub.trim() || undefined, mediaId: leftId }, right: { label: vs.right.trim(), sub: vs.rightSub.trim() || undefined, mediaId: rightId }, hours: vs.hours } : null,
      });
      router.push('/feed');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const highlighted = useMemo(() => {
    if (detected == null) return null;
    const m = text.match(/(épisode|episode|ép\.?|ep\.?|eps)\s*\d+|s\d+\s*e\d+/i);
    return m;
  }, [text, detected]);

  return (
    <>
      <JpMark text="書く" />
      <header className="relative z-10 flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),20px)] lg:pt-6">
        <IconButton icon="x" label="Fermer" onClick={() => router.back()} />
        <p className="flex-1 text-center text-[15px] font-bold">Nouvelle publication</p>
        <Button size="sm" disabled={!canPublish} onClick={publish}>{busy ? 'Envoi…' : 'Publier'}</Button>
      </header>
      <div className="px-5 pt-4">
        <Tabs items={[{ id: 'post', label: 'Publication' }, { id: 'versus', label: 'Versus' }]} value={mode} onChange={setMode} />
      </div>
      <div className="flex gap-3 px-5 pt-5">
        <Avatar src={me.data?.avatarUrl} size={42} />
        <div className="min-w-0 flex-1">
          <label htmlFor="text" className="sr-only">Ton texte</label>
          <textarea
            id="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            rows={4}
            placeholder={mode === 'versus' ? 'Pose la question du duel…' : 'Quoi de neuf, otaku ?'}
            className="w-full resize-none bg-transparent text-[17px] leading-normal font-medium outline-none placeholder:text-ink-muted"
          />
          {highlighted && (
            <p className="text-body-sm text-ink-muted">Repéré : <mark className="rounded-md bg-primary-soft px-1 font-bold text-primary-strong">{highlighted[0]}</mark></p>
          )}
          <p className="text-right text-caption text-ink-muted">{text.length}/500</p>
        </div>
      </div>

      {mode === 'versus' && (
        <div className="grid grid-cols-2 gap-2.5 px-4 pt-3">
          {(['left', 'right'] as const).map((side) => (
            <Card key={side} className="flex flex-col gap-2 p-3">
              <label className="relative flex h-28 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-primary-soft text-primary-strong">
                {vsImg[side] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={vsImg[side]!.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <Icon name="image" size={26} />
                )}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setVsImg({ ...vsImg, [side]: { file: f, url: URL.createObjectURL(f) } }); }} />
              </label>
              <input value={side === 'left' ? vs.left : vs.right} onChange={(e) => setVs({ ...vs, [side]: e.target.value })} maxLength={40} placeholder={side === 'left' ? 'Camp 1' : 'Camp 2'} className="h-10 rounded-md bg-surface px-3 font-bold outline-none focus:ring-2 focus:ring-primary" aria-label={side === 'left' ? 'Premier camp' : 'Second camp'} />
              <input value={side === 'left' ? vs.leftSub : vs.rightSub} onChange={(e) => setVs({ ...vs, [side === 'left' ? 'leftSub' : 'rightSub']: e.target.value })} maxLength={60} placeholder="Anime (facultatif)" className="h-9 rounded-md bg-surface px-3 text-body-sm outline-none focus:ring-2 focus:ring-primary" aria-label="Anime du camp" />
            </Card>
          ))}
          <div className="col-span-2 flex items-center gap-2 pt-1">
            <span className="text-body-sm font-bold">Durée du vote</span>
            {[24, 48, 168].map((h) => <Chip key={h} active={vs.hours === h} onClick={() => setVs({ ...vs, hours: h })}>{h === 168 ? '7 jours' : `${h} h`}</Chip>)}
          </div>
        </div>
      )}

      {mode === 'post' && images.length > 0 && (
        <div className="flex flex-col gap-2 px-4 pt-3">
          <div className="grid grid-cols-4 gap-2">
            {images.map((im, i) => (
              <div key={im.url} className="relative aspect-square overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" className="h-full w-full object-cover" />
                <button type="button" aria-label="Retirer l’image" onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-[rgba(17,19,60,.7)] text-white"><Icon name="x" size={14} weight="bold" /></button>
              </div>
            ))}
          </div>
          {images.length >= 2 && (
            <div className="flex gap-2">
              <Chip icon="squares-four" active={!manga} onClick={() => setManga(false)}>Grille</Chip>
              <Chip icon="scroll" active={manga} onClick={() => setManga(true)}>Planche de manga</Chip>
            </div>
          )}
        </div>
      )}

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pt-4">
        {mode === 'post' && (
          <label className={cx('glass inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill px-3.5 text-[13px] font-bold whitespace-nowrap', images.length >= 4 && 'pointer-events-none opacity-50')}>
            <Icon name="image" size={15} className="text-primary-strong" />Images {images.length}/4
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => add(e.target.files)} />
          </label>
        )}
        {(['public', 'nakama', 'guild'] as const).map((v) => (
          <Chip key={v} icon={v === 'public' ? 'planet' : v === 'nakama' ? 'users' : 'shield'} active={visibility === v} onClick={() => setVisibility(v)}>
            {v === 'public' ? 'Public' : v === 'nakama' ? 'Nakama' : 'Guild'}
          </Chip>
        ))}
      </div>
      <div className="px-5 pt-4">
        <p className="mb-2 text-label">Anime concerné</p>
        <div className="flex flex-wrap gap-2">
          {(animes.data ?? []).map((a) => <Chip key={a.id} icon="television" active={anime === a.id} onClick={() => setAnime(anime === a.id ? null : a.id)}>{a.title}</Chip>)}
        </div>
      </div>

      {(askSpoiler || spoilerChoice === 'yes') && (
        <div className="glass relative mx-4 mt-16 rounded-xl p-4 pr-5">
          <Kami mood="question" size={120} className="absolute -top-[70px] -right-1.5" />
          <p className="font-display max-w-[220px] text-heading">C’est un spoiler, non ?</p>
          <p className="mt-1.5 max-w-[250px] text-body-sm text-ink-muted">
            Tu parles de l’épisode {spoilerEp}. Je le cache aux nakama qui n’y sont pas encore{anime ? '.' : ' : choisis l’anime concerné.'}
          </p>
          <div className="mt-3.5 flex items-center gap-2.5 rounded-lg bg-primary-soft px-3 py-2.5">
            <Icon name="eye-slash" size={20} className="text-primary-strong" />
            <p className="flex-1 text-body-sm font-bold">Masquer jusqu’à l’épisode</p>
            <button type="button" aria-label="Épisode précédent" className="flex size-8 items-center justify-center rounded-full bg-surface" onClick={() => setEpisode(Math.max(1, (spoilerEp ?? 1) - 1))}>−</button>
            <span className="font-display w-7 text-center text-[15px] font-semibold text-primary-strong">{spoilerEp}</span>
            <button type="button" aria-label="Épisode suivant" className="flex size-8 items-center justify-center rounded-full bg-surface" onClick={() => setEpisode((spoilerEp ?? 0) + 1)}>+</button>
          </div>
          {askSpoiler && (
            <div className="mt-3 flex gap-2.5">
              <Button size="sm" className="flex-1" onClick={() => setSpoilerChoice('yes')}>Oui, masquer</Button>
              <Button size="sm" variant="glass" className="flex-1" onClick={() => setSpoilerChoice('no')}>Pas un spoiler</Button>
            </div>
          )}
        </div>
      )}
      {error && <p className="px-5 pt-4 text-body-sm font-semibold text-danger">{error}</p>}
    </>
  );
}

export default function PublishPage() {
  return (
    <Suspense>
      <Composer />
    </Suspense>
  );
}
