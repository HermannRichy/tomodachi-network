'use client';
import { useMe } from '@tomodachi/client';
import { kamiMoods } from '@tomodachi/design-tokens';
import { Icon } from '@/components/icon';
import { Badge3D, Button, Card, JpMark, Kami, Overline, TopBar } from '@/components/ui';

const frames = [
  { id: 'aurore', name: 'Cadre Aurore', price: 120, style: 'conic-gradient(#8443FF,#D6D0F9,#fff,#8443FF)' },
  { id: 'nuit', name: 'Cadre Nuit', price: 150, style: 'conic-gradient(#11133C,#8443FF,#11133C)' },
  { id: 'lilas', name: 'Cadre Lilas', price: 90, style: 'conic-gradient(#D6D0F9,#fff,#D6D0F9)' },
];

export default function ShopPage() {
  const me = useMe();
  const coins = me.data?.coins ?? 0;
  return (
    <>
      <JpMark text="ショップ" />
      <TopBar title="Boutique" back="/parametres" right={<span className="glass flex h-11 items-center gap-1.5 rounded-pill px-3.5 font-bold"><Icon name="coins" size={18} weight="fill" className="text-primary" />{coins}</span>} />
      <div className="flex flex-col gap-5 px-4 pt-3">
        <Card className="flex items-center gap-3 p-4">
          <Kami mood="joie" size={70} animated={false} className="-my-2" />
          <p className="flex-1 text-body-sm text-ink-muted">Gagne des pièces en montant de niveau et en finissant les défis d’arc. Les achats arrivent avec la prochaine mise à jour de l’API.</p>
        </Card>
        <Overline className="px-1">Stickers Kami-sama</Overline>
        <div className="grid grid-cols-4 gap-2">
          {kamiMoods.map((m) => (
            <Card key={m} className="flex flex-col items-center gap-1 p-2">
              <Kami mood={m} size={64} animated={false} />
              <span className="text-[11.5px] font-bold text-primary-strong">Offert</span>
            </Card>
          ))}
        </div>
        <Overline className="px-1">Cadres d’avatar</Overline>
        <div className="grid grid-cols-3 gap-2.5">
          {frames.map((f) => (
            <Card key={f.id} className="flex flex-col items-center gap-2 p-3 text-center">
              <span className="size-16 rounded-full p-[3px]" style={{ background: f.style }}><span className="block size-full rounded-full bg-surface" /></span>
              <span className="text-[12.5px] font-bold">{f.name}</span>
              <Button size="sm" variant="soft" className="h-8 w-full px-2 text-[12.5px]" disabled>{f.price} pièces</Button>
            </Card>
          ))}
        </div>
        <Overline className="px-1">Badges spéciaux</Overline>
        <Card className="flex items-center gap-3 p-4">
          <Badge3D icon="couronne" size={64} />
          <div className="flex-1"><p className="font-bold">Couronne de saison</p><p className="text-caption text-ink-muted">Réservée à la guild gagnante de l’arc.</p></div>
        </Card>
      </div>
    </>
  );
}
