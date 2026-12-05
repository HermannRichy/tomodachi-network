'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { timecode, useConversation } from '@tomodachi/client';
import { Icon, type IconName } from './icon';
import { Avatar, cx, Img } from './ui';

function CallButton({ icon, label, on, onClick, danger }: { icon: IconName; label: string; on?: boolean; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={on} className="flex flex-col items-center gap-1.5">
      <span className={cx('flex size-16 items-center justify-center rounded-full transition-colors', danger ? 'bg-danger text-white' : on ? 'bg-white text-[#11133C]' : 'glass-light text-white')}>
        <Icon name={icon} size={26} weight="fill" />
      </span>
      <span className="text-[12px] font-semibold text-white/85">{label}</span>
    </button>
  );
}

/** Appel vocal ou vidéo (l'audio et la vidéo passeront par LiveKit côté API). */
export function Call({ video }: { video: boolean }) {
  const c = useSearchParams().get('c') ?? 'c-aiko';
  const conv = useConversation(c);
  const router = useRouter();
  const [t, setT] = useState(0);
  const [mute, setMute] = useState(false);
  const [cam, setCam] = useState(video);
  useEffect(() => {
    const i = setInterval(() => setT((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, []);
  const user = conv.data?.user;
  const name = user?.displayName ?? conv.data?.guild?.name ?? '';
  return (
    <div className="relative flex min-h-dvh flex-col items-center overflow-hidden bg-[#11133C] text-white">
      {video && cam ? (
        <Img src={user?.avatarUrl} className="absolute inset-0 h-full w-full scale-110 blur-[2px]" />
      ) : (
        <Img src={user?.avatarUrl} className="absolute inset-0 h-full w-full scale-125 opacity-40 blur-[40px]" />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,19,60,.5),rgba(17,19,60,.2)_40%,rgba(17,19,60,.85))]" />
      <div className="relative flex flex-col items-center pt-[max(env(safe-area-inset-top),64px)]">
        {!(video && cam) && (
          <span className="relative">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#8443FF]/40" style={{ animationDuration: '2.4s' }} />
            <Avatar src={user?.avatarUrl} size={140} className="relative rounded-full border-4 border-white/30" />
          </span>
        )}
        <p className="font-display mt-6 text-title">{name}</p>
        <p className="mt-1 text-body-sm text-[#D6D0F9]">{t < 3 ? 'Appel en cours…' : timecode(t)}</p>
      </div>
      {video && (
        <div className="absolute top-[max(env(safe-area-inset-top),20px)] right-4 h-36 w-24 overflow-hidden rounded-lg border-2 border-white/30 bg-[#1C1F52]">
          <Img src="asset:moi" className="h-full w-full" />
        </div>
      )}
      <div className="relative mt-auto flex gap-6 pb-[max(env(safe-area-inset-bottom),48px)]">
        <CallButton icon={mute ? 'microphone-slash' : 'microphone'} label={mute ? 'Muet' : 'Micro'} on={mute} onClick={() => setMute(!mute)} />
        {video && <CallButton icon={cam ? 'video-camera' : 'video-camera-slash'} label="Caméra" on={!cam} onClick={() => setCam(!cam)} />}
        <CallButton icon="phone-disconnect" label="Raccrocher" danger onClick={() => router.back()} />
      </div>
    </div>
  );
}
