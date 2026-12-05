'use client';
import { useState } from 'react';
import { users } from '@tomodachi/fixtures';
import { Icon } from '@/components/icon';
import { Avatar, IconButton, Img, Kami, Pill } from '@/components/ui';

const chat = [
  { u: users.aiko, t: 'Trop beau ce dessin !' },
  { u: users.kofi, t: 'Tu fais le décor comment ?' },
  { u: users.yuna, t: 'SUGOI' },
];

/** Live d'un nakama (dessin, cosplay, discussion) : la vidéo passera par LiveKit. */
export default function LivePage() {
  const [likes, setLikes] = useState(0);
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#11133C] text-white">
      <Img src="asset:crepuscule" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,19,60,.55),transparent_30%,transparent_55%,rgba(17,19,60,.9))]" />
      <div className="relative flex items-center gap-3 px-4 pt-[max(env(safe-area-inset-top),16px)]">
        <Avatar src={users.aiko.avatarUrl} size={42} ring />
        <div className="min-w-0 flex-1"><p className="font-bold">Aïko</p><p className="text-caption text-[#D6D0F9]">Fan art en direct</p></div>
        <Pill tone="live">LIVE</Pill>
        <span className="glass-light flex items-center gap-1 rounded-pill px-2.5 py-1 text-[12px] font-bold"><Icon name="eye" size={14} />312</span>
        <IconButton icon="x" label="Quitter le live" href="/feed" variant="light" size={40} />
      </div>
      <div className="relative mt-auto flex items-end gap-3 px-4 pb-[max(env(safe-area-inset-bottom),20px)]">
        <ul className="flex min-w-0 flex-1 flex-col gap-2">
          {chat.map((m, i) => (
            <li key={i} className="flex items-center gap-2"><Avatar src={m.u.avatarUrl} size={28} /><p className="text-[13.5px]"><b>{m.u.displayName}</b> {m.t}</p></li>
          ))}
          <li className="glass-light mt-1 flex h-11 items-center rounded-pill px-4 text-body-sm text-white/70">Écris un message…</li>
        </ul>
        <div className="flex flex-col items-center gap-3">
          <Kami mood="joie" size={64} />
          <button type="button" onClick={() => setLikes(likes + 1)} aria-label="Envoyer un Sugoi" className="flex size-14 items-center justify-center rounded-full bg-[#8443FF] active:scale-90">
            <Icon name="sparkle" size={26} weight="fill" />
          </button>
          <span className="text-[12px] font-bold">{likes}</span>
        </div>
      </div>
    </div>
  );
}
