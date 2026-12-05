'use client';
import Link from 'next/link';
import { classLabel, useMe } from '@tomodachi/client';
import { Avatar, Button, Card, JpMark, Kami, Overline, TopBar } from '@/components/ui';

export default function SenpaiPage() {
  const me = useMe();
  const m = me.data;
  const canBeSenpai = (m?.level ?? 0) >= 10;
  return (
    <>
      <JpMark text="先輩" />
      <TopBar title="Senpai et kohai" back="/profil" />
      <div className="flex flex-col gap-5 px-4 pt-3">
        <div className="relative overflow-hidden rounded-xl bg-night p-5 text-white">
          <p className="font-display text-[20px] font-semibold">Le parrainage</p>
          <p className="mt-1.5 max-w-[240px] text-body-sm text-[#D6D0F9]">Un senpai guide jusqu’à 3 kohai. Chaque niveau gagné par un kohai rapporte de l’EXP aux deux.</p>
          <Kami mood="clin" size={110} className="absolute -right-3 -bottom-4" />
        </div>
        <Overline className="px-1">Mon senpai</Overline>
        {m?.senpai ? (
          <Link href={`/membre/${m.senpai.username}`} className="glass flex items-center gap-3 rounded-xl p-4">
            <Avatar src={m.senpai.avatarUrl} size={52} />
            <span className="flex-1"><span className="block font-bold">{m.senpai.displayName}</span><span className="block text-caption text-ink-muted">{classLabel[m.senpai.playerClass]} · niv {m.senpai.level}</span></span>
          </Link>
        ) : (
          <Card className="p-4 text-body-sm text-ink-muted">Tu n’as pas encore de senpai. Demande à un nakama de niveau 10 ou plus depuis son profil.</Card>
        )}
        <Overline className="px-1">Mes kohai · {m?.stats.kohai ?? 0}/3</Overline>
        <Card className="flex flex-col items-center gap-2 p-5 text-center">
          <p className="text-body-sm text-ink-muted">{canBeSenpai ? 'Tu peux parrainer jusqu’à 3 kohai. Partage ton profil aux nouveaux.' : 'Atteins le niveau 10 pour devenir senpai.'}</p>
          {canBeSenpai && <Button size="sm" href="/radar">Trouver des kohai</Button>}
        </Card>
      </div>
    </>
  );
}
