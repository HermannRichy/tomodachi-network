// Publications (mobile) : planche de manga, versus, spoiler verrouillé, réactions (picker + impact frame).
import { Canvas, Group, Image as SkImage, Path, Skia, useImage, type DataSourceParam } from '@shopify/react-native-skia';
import { classLabel, compact, reactionKinds, reactionMeta, timeAgo, useReact, useVote } from '@tomodachi/client';
import type { PostView, ReactionKind, UserCard } from '@tomodachi/types';
import { Link, router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, Share, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { src } from '@/lib/asset';
import { heavy, success, tap, thump } from '@/lib/haptics';
import { Icon } from './icon';
import { Avatar, cx, Glass, Img, Kami, T } from './ui';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/* ------------------------------------------------------------------ Texte */

export function RichText({ text, className, numberOfLines }: { text: string; className?: string; numberOfLines?: number }) {
  const parts = text.split(/([#@][\p{L}\p{N}_]+)/u);
  return (
    <Text numberOfLines={numberOfLines} className={cx('font-text text-body text-ink', className)}>
      {parts.map((p, i) =>
        p.startsWith('#') ? (
          <Text key={i} className="font-text-bold text-primary-strong" onPress={() => router.push({ pathname: '/explorer', params: { q: p.slice(1) } })}>{p}</Text>
        ) : p.startsWith('@') ? (
          <Text key={i} className="font-text-bold text-primary-strong" onPress={() => router.push(`/membre/${p.slice(1)}`)}>{p}</Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

export function AuthorLine({ user, meta, right }: { user: UserCard; meta?: string; right?: ReactNode }) {
  return (
    <View className="flex-row items-center gap-3">
      <Pressable onPress={() => router.push(`/membre/${user.username}`)}><Avatar src={user.avatarUrl} size={42} online={user.online} /></Pressable>
      <Pressable className="flex-1" onPress={() => router.push(`/membre/${user.username}`)}>
        <View className="flex-row items-center gap-1">
          <T weight="bold" className="text-[15px]" numberOfLines={1}>{user.displayName}</T>
          {user.level >= 10 && <Icon name="seal-check" size={16} weight="fill" className="text-primary" />}
        </View>
        <T variant="caption" className="mt-px text-ink-muted" numberOfLines={1}>{meta ?? `${classLabel[user.playerClass]} · niv ${user.level}`}</T>
      </Pressable>
      {right}
    </View>
  );
}

/* ------------------------------------------------------------------ Images découpées (Skia) */

const skSource = (url: string | null | undefined): DataSourceParam => {
  const s = src(url);
  if (!s) return null;
  return typeof s === 'number' ? s : ((s as { uri?: string }).uri ?? null);
};

function ClippedImage({ url, points }: { url: string | null | undefined; points: [number, number][] }) {
  const image = useImage(skSource(url));
  const path = useMemo(() => {
    const p = Skia.Path.Make();
    points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.close();
    return p;
  }, [points]);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  return (
    <Group clip={path}>
      <Path path={path} color="#D6D0F9" />
      {image && <SkImage image={image} x={x0} y={y0} width={x1 - x0} height={y1 - y0} fit="cover" />}
    </Group>
  );
}

/** Plusieurs images = une planche de manga : cases en diagonale, gouttières, onomatopée, Kami-sama qui déborde. */
export function MangaPanels({ media, width, height = 220, kami = true }: { media: PostView['media']; width: number; height?: number; kami?: boolean }) {
  const g = 6;
  const W = width;
  const H = height;
  const mid = W * 0.5;
  const [a, b, c] = media;
  return (
    <View style={{ width: W, height: H }}>
      <Canvas style={{ width: W, height: H, borderRadius: 18 }}>
        <ClippedImage url={a?.url} points={[[mid * 0.1, 0], [mid - g / 2, 0], [mid - g / 2, H], [0, H]]} />
        <ClippedImage url={b?.url} points={[[mid + g / 2, 0], [W, 0], [W, H * 0.42], [mid + g / 2, H * 0.5]]} />
        <ClippedImage url={c?.url ?? b?.url} points={[[mid + g / 2, H * 0.5 + g * 1.4], [W, H * 0.42 + g * 1.4], [W, H], [mid + g / 2, H]]} />
      </Canvas>
      <View className="absolute bottom-3 left-3 rounded-md bg-white px-2 py-0.5">
        <Text className="font-jp text-[12px] tracking-[1px] text-[#11133C]">ドン!</Text>
      </View>
      {kami && <View style={{ position: 'absolute', top: -32, right: -10 }}><Kami mood="surpris" size={88} animated={false} /></View>}
    </View>
  );
}

function Media({ post, width }: { post: PostView; width: number }) {
  const m = post.media;
  if (!m.length) return null;
  if (post.layout === 'manga' && m.length >= 2) return <MangaPanels media={m} width={width} />;
  if (m.length === 1) return <Img src={m[0]!.url} style={{ width, height: width * 0.72, borderRadius: 18 }} />;
  const half = (width - 6) / 2;
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {m.slice(0, 4).map((x) => <Img key={x.id} src={x.url} style={{ width: half, height: m.length === 2 ? 220 : 120, borderRadius: 14 }} />)}
    </View>
  );
}

/* ------------------------------------------------------------------ Versus */

export function Versus({ post, width, height = 170 }: { post: PostView; width: number; height?: number }) {
  const v = post.versus!;
  const vote = useVote();
  const W = width;
  const H = height;
  const cut = 0.14 * W * 0.5;
  const choose = (side: 'left' | 'right') => {
    if (v.closed) return;
    thump();
    vote.mutate({ id: post.id, side });
  };
  const label = (k: 'left' | 'right') => {
    const s = v[k];
    const left = k === 'left';
    return (
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 12, [left ? 'left' : 'right']: 14, alignItems: left ? 'flex-start' : 'flex-end' }}>
        <T variant="heading" className="text-[15px] text-white">{s.label}</T>
        {s.sub && <T weight="semibold" className="text-[11px] text-white/90">{s.sub}</T>}
      </View>
    );
  };
  return (
    <View style={{ width: W, height: H, borderRadius: 20, overflow: 'hidden' }}>
      <Canvas style={{ width: W, height: H }}>
        <ClippedImage url={v.left.mediaUrl} points={[[0, 0], [W / 2 + cut, 0], [W / 2 - cut, H], [0, H]]} />
        <ClippedImage url={v.right.mediaUrl} points={[[W / 2 + cut + 4, 0], [W, 0], [W, H], [W / 2 - cut + 4, H]]} />
      </Canvas>
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, flexDirection: 'row' }}>
        <View style={{ flex: 1, backgroundColor: v.myVote === 'right' ? 'rgba(17,19,60,.55)' : 'rgba(132,67,255,.3)' }} />
        <View style={{ flex: 1, backgroundColor: v.myVote === 'left' ? 'rgba(17,19,60,.6)' : 'rgba(17,19,60,.35)' }} />
      </View>
      <Pressable accessibilityLabel={`Voter pour ${v.left.label}`} onPress={() => choose('left')} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: W / 2 }} />
      <Pressable accessibilityLabel={`Voter pour ${v.right.label}`} onPress={() => choose('right')} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: W / 2 }} />
      {label('left')}
      {label('right')}
      {v.myVote && <View pointerEvents="none" style={{ position: 'absolute', top: 12, [v.myVote === 'left' ? 'left' : 'right']: 12 }}><Icon name="check-circle" size={22} weight="fill" color="#fff" /></View>}
      <View pointerEvents="none" style={{ position: 'absolute', left: W / 2 - 29, top: H / 2 - 29, width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], shadowColor: '#11133C', shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 }}>
        <Text className="font-display-bold text-[21px] italic text-[#8443FF]">VS</Text>
      </View>
    </View>
  );
}

export function VoteBar({ post }: { post: PostView }) {
  const v = post.versus!;
  const pct = v.total ? Math.round((v.left.votes / v.total) * 100) : 50;
  const [now] = useState(() => Date.now());
  const days = Math.ceil((new Date(v.endsAt).getTime() - now) / 86_400_000);
  return (
    <View className="gap-2">
      {v.myVote || v.closed ? (
        <View className="h-11 flex-row overflow-hidden rounded-pill bg-primary-soft">
          <View className="flex-row items-center justify-between bg-primary px-3.5" style={{ width: `${Math.max(pct, 24)}%` }}>
            <T weight="bold" className="text-[13px] text-white" numberOfLines={1}>{v.left.label}</T>
            <T weight="bold" className="text-[13px] text-white">{pct} %</T>
          </View>
          <View className="flex-1 flex-row items-center justify-end px-3.5">
            <T weight="bold" className="text-[13px]" numberOfLines={1}>{100 - pct} % · {v.right.label}</T>
          </View>
        </View>
      ) : (
        <T weight="bold" className="text-center text-body-sm text-primary-strong">Touche un côté pour voter</T>
      )}
      <T variant="caption" className="text-ink-muted">{v.total.toLocaleString('fr-FR')} votes · {v.closed || days <= 0 ? 'vote terminé' : days <= 1 ? 'se termine aujourd’hui' : `se termine dans ${days} jours`}</T>
    </View>
  );
}

/* ------------------------------------------------------------------ Spoiler verrouillé */

export function SpoilerLock({ post, children }: { post: PostView; children: ReactNode }) {
  const sp = post.spoiler;
  const [open, setOpen] = useState(!sp?.hidden);
  const hold = useSharedValue(0);
  const C = 2 * Math.PI * 30;
  const ring = useAnimatedProps(() => ({ strokeDasharray: [C * hold.value, C] }));
  if (!sp || open) return <>{children}</>;
  const start = () => {
    tap();
    hold.value = withTiming(1, { duration: 1200, easing: Easing.linear });
  };
  const stop = () => { hold.value = withTiming(0, { duration: 150 }); };
  const cover = post.media[0]?.url;
  return (
    <View className="h-[330px] overflow-hidden rounded-[22px] bg-night">
      {cover && <Img src={cover} blur={24} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />}
      <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,19,60,.4)' }} />
      <View className="items-center pt-6"><Kami mood="agace" size={150} /></View>
      <View className="items-center px-4">
        <T variant="heading" className="text-white">Pas si vite !</T>
        <T className="mt-1 text-center text-[13px] text-white/90">Spoiler de l’épisode {sp.episode}{sp.animeTitle ? ` de ${sp.animeTitle}` : ''}{sp.seen != null ? ` · tu en es au ${sp.seen}` : ''}</T>
      </View>
      <Pressable
        onPressIn={start}
        onPressOut={stop}
        onLongPress={() => { success(); setOpen(true); }}
        delayLongPress={1200}
        accessibilityLabel="Maintiens pour révéler le spoiler"
        className="absolute bottom-5 self-center items-center gap-1.5"
      >
        <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={64} height={64} style={{ position: 'absolute' }}>
            <Circle cx={32} cy={32} r={30} fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)" strokeWidth={3} />
            <AnimatedCircle cx={32} cy={32} r={30} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" animatedProps={ring} transform="rotate(-90 32 32)" />
          </Svg>
          <Icon name="hand-pointing" size={26} weight="fill" color="#fff" />
        </View>
        <T weight="bold" className="text-[12px] text-white">Maintiens pour révéler</T>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------------------------ Réactions */

const rBg: Record<ReactionKind, string> = { sugoi: '#8443FF', kawaii: '#D6D0F9', nani: '#11133C', bof: '#FFFFFF' };
const rFg: Record<ReactionKind, string> = { sugoi: '#FFFFFF', kawaii: '#6A2EE6', nani: '#FFFFFF', bof: '#11133C' };

export function ReactionDot({ kind, size = 20 }: { kind: ReactionKind; size?: number }) {
  return (
    <View className="items-center justify-center rounded-full border-2 border-surface" style={{ width: size, height: size, backgroundColor: rBg[kind] }}>
      <Icon name={reactionMeta[kind].icon} size={Math.round(size * 0.55)} weight="fill" color={rFg[kind]} />
    </View>
  );
}

export function ReactionSummary({ post }: { post: PostView }) {
  const kinds = reactionKinds.filter((k) => post.reactions[k] > 0).sort((a, b) => post.reactions[b] - post.reactions[a]).slice(0, 3);
  const total = reactionKinds.reduce((n, k) => n + post.reactions[k], 0);
  if (!total && !post.commentCount) return null;
  const mine = post.myReactions.length > 0;
  const names = post.reactedBy.slice(0, 2);
  const others = total - names.length - (mine ? 1 : 0);
  const who = [mine ? 'Toi' : null, ...names].filter(Boolean).join(', ');
  return (
    <View className="flex-row items-center gap-2">
      {kinds.length > 0 && <View className="flex-row">{kinds.map((k, i) => <View key={k} style={{ marginLeft: i ? -6 : 0 }}><ReactionDot kind={k} /></View>)}</View>}
      <T className="flex-1 text-[13px] text-ink-muted" numberOfLines={1}>{total > 0 ? (who ? `${who}${others > 0 ? ` et ${compact(others)} autres` : ''}` : compact(total)) : ''}</T>
      {post.commentCount > 0 && <T className="text-[13px] text-ink-muted">{compact(post.commentCount)} commentaire{post.commentCount > 1 ? 's' : ''}</T>}
    </View>
  );
}

/** Impact frame : lignes de vitesse et onomatopée tamponnée au centre de l'écran. */
export function ImpactFrame({ kind, onDone }: { kind: ReactionKind; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const m = reactionMeta[kind];
  useEffect(() => {
    heavy();
    const t = setTimeout(onDone, 950);
    return () => clearTimeout(t);
  }, [onDone]);
  const S = Math.max(width, height) * 1.2;
  const lines = Array.from({ length: 36 }, (_, i) => {
    const a = (i * 10 * Math.PI) / 180;
    const r1 = 70 + (i % 3) * 14;
    return { x1: 200 + r1 * Math.cos(a), y1: 200 + r1 * Math.sin(a), x2: 200 + 300 * Math.cos(a), y2: 200 + 300 * Math.sin(a), w: i % 2 ? 2.5 : 5, o: i % 2 ? 0.18 : 0.3 };
  });
  return (
    <Modal transparent animationType="none" visible statusBarTranslucent>
      <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View entering={ZoomIn.duration(220)} style={{ position: 'absolute', width: S, height: S }}>
          <Svg width={S} height={S} viewBox="0 0 400 400">
            {lines.map((l, i) => <Line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#11133C" strokeWidth={l.w} strokeLinecap="round" opacity={l.o} />)}
          </Svg>
        </Animated.View>
        <Animated.View entering={ZoomIn.springify().damping(9)} style={{ alignItems: 'center', transform: [{ rotate: '-10deg' }] }}>
          <Text className="font-jp text-[22px] tracking-[4px] text-[#11133C]">{m.jp}</Text>
          <Text className="font-display-bold text-[54px] italic text-white" style={{ textShadowColor: '#8443FF', textShadowOffset: { width: 5, height: 5 }, textShadowRadius: 0 }}>
            {m.shout}
          </Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Un seul bouton Sugoi ; appui long : picker Sugoi, Kawaii, Nani, Bof. */
export function ReactButton({ post, onImpact }: { post: PostView; onImpact: (k: ReactionKind) => void }) {
  const react = useReact();
  const [picker, setPicker] = useState(false);
  const current = post.myReactions[0];
  const m = reactionMeta[current ?? 'sugoi'];
  const choose = (k: ReactionKind) => {
    setPicker(false);
    const adding = !post.myReactions.includes(k);
    react.mutate({ id: post.id, kind: k });
    if (adding && k !== 'bof') onImpact(k);
    else tap();
  };
  return (
    <View className="flex-1">
      {picker && (
        <Animated.View entering={FadeIn.duration(120)} className="absolute bottom-[52px] left-0 z-30 flex-row gap-1.5 rounded-pill border border-line bg-surface p-1.5" style={{ shadowColor: '#11133C', shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 }}>
          {reactionKinds.map((k, i) => (
            <Animated.View key={k} entering={ZoomIn.delay(i * 40).springify().damping(10)}>
              <Pressable onPress={() => choose(k)} accessibilityLabel={reactionMeta[k].label} className="items-center gap-1">
                <View className="h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: rBg[k], borderWidth: post.myReactions.includes(k) ? 2 : k === 'bof' ? 1 : 0, borderColor: post.myReactions.includes(k) ? '#8443FF' : '#E7E5F3' }}>
                  <Icon name={reactionMeta[k].icon} size={24} weight="fill" color={rFg[k]} />
                </View>
                <T weight="bold" className="text-[11px]">{reactionMeta[k].label}</T>
              </Pressable>
            </Animated.View>
          ))}
        </Animated.View>
      )}
      <Pressable
        onPress={() => (picker ? setPicker(false) : choose(current ?? 'sugoi'))}
        onLongPress={() => { thump(); setPicker(true); }}
        delayLongPress={380}
        accessibilityLabel={current ? `${m.label}, appui long pour changer` : 'Sugoi, appui long pour plus de réactions'}
        className="h-11 flex-row items-center justify-center gap-2 rounded-md active:bg-primary-soft/60"
      >
        <Icon name={m.icon} size={22} weight={current ? 'fill' : 'regular'} className={current ? 'text-primary' : 'text-ink'} />
        <T weight="semibold" className={cx('text-[14px]', current ? 'text-primary' : 'text-ink')}>{m.label}</T>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------------------------ Carte */

export function PostCard({ post, detail = false }: { post: PostView; detail?: boolean }) {
  const { width } = useWindowDimensions();
  const inner = Math.min(width, 640) - 32 - 32;
  const [impact, setImpact] = useState<ReactionKind | null>(null);
  const jolt = useSharedValue(0);
  const joltStyle = useAnimatedStyle(() => ({ transform: [{ translateX: jolt.value }] }));
  const onImpact = (k: ReactionKind) => {
    setImpact(k);
    jolt.value = withSequence(withTiming(4, { duration: 50 }), withTiming(-4, { duration: 60 }), withSpring(0));
  };
  const meta = `${classLabel[post.author.playerClass]} · niv ${post.author.level} · ${timeAgo(post.createdAt)}${post.guild ? ` · ${post.guild.name}` : ''}`;
  const open = () => router.push(`/publication/${post.id}`);
  return (
    <Animated.View style={joltStyle}>
      <Glass className="gap-3 p-4 pb-2">
        <AuthorLine user={post.author} meta={meta} right={<Pressable accessibilityLabel="Options" onPress={() => router.push({ pathname: '/signaler', params: { post: post.id } })} hitSlop={8} className="h-9 w-9 items-center justify-center"><Icon name="dots-three" size={22} className="text-ink-muted" /></Pressable>} />
        {post.versus ? (
          <Pressable onPress={open}><T variant="heading" className={detail ? 'text-[20px] leading-[25px]' : 'text-[16px]'}>{post.text.replace(/\s*#\S+/g, '') || 'Qui gagne ?'}</T></Pressable>
        ) : (
          <Pressable onPress={detail ? undefined : open}><RichText text={post.text} numberOfLines={detail ? undefined : 6} /></Pressable>
        )}
        <SpoilerLock post={post}>
          {post.versus ? (
            <View className="gap-3">
              <Versus post={post} width={inner} height={detail ? 240 : 170} />
              <VoteBar post={post} />
            </View>
          ) : (
            <Pressable onPress={detail ? undefined : open}><Media post={post} width={inner} /></Pressable>
          )}
        </SpoilerLock>
        {post.animes.length > 0 && (
          <View className="flex-row flex-wrap gap-1.5">
            {post.animes.map((a) => (
              <Link key={a.id} href={`/anime/${a.id}`} asChild>
                <Pressable className="h-8 flex-row items-center gap-1.5 rounded-pill bg-primary-soft px-3">
                  <Icon name="television" size={14} className="text-primary-strong" />
                  <T weight="bold" className="text-[12.5px] text-primary-strong">{a.title}</T>
                </Pressable>
              </Link>
            ))}
          </View>
        )}
        <ReactionSummary post={post} />
        <View className="-mx-1 flex-row border-t border-line pt-1">
          <ReactButton post={post} onImpact={onImpact} />
          <Pressable onPress={open} className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-md active:bg-primary-soft/60">
            <Icon name="chat-circle" size={22} />
            <T weight="semibold" className="text-[14px]">Commenter</T>
          </Pressable>
          <Pressable onPress={() => Share.share({ message: `${post.author.displayName} sur Tomodachi : ${post.text.slice(0, 120)}` })} className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-md active:bg-primary-soft/60">
            <Icon name="share-network" size={22} />
            <T weight="semibold" className="text-[14px]">Partager</T>
          </Pressable>
        </View>
      </Glass>
      {impact && <ImpactFrame kind={impact} onDone={() => setImpact(null)} />}
    </Animated.View>
  );
}
