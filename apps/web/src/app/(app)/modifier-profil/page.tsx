'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { classLabel, useMe, useUpdateMe } from '@tomodachi/client';
import type { PlayerClassId } from '@tomodachi/types';
import { Avatar, Button, cx, Field, Img, TopBar } from '@/components/ui';

export default function EditProfilePage() {
  const me = useMe();
  const update = useUpdateMe();
  const router = useRouter();
  const [f, setF] = useState({ displayName: '', bio: '', city: '', playerClass: 'mage' as PlayerClassId });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (me.data) setF({ displayName: me.data.displayName, bio: me.data.bio ?? '', city: me.data.city ?? '', playerClass: me.data.playerClass });
  }, [me.data]);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    update.mutate({ displayName: f.displayName, bio: f.bio, city: f.city, playerClass: f.playerClass }, { onSuccess: () => router.push('/profil') });
  };
  return (
    <form onSubmit={save}>
      <TopBar title="Modifier le profil" back="/profil" right={<Button type="submit" size="sm" disabled={update.isPending}>Enregistrer</Button>} />
      <div className="relative mx-4 mt-3 h-36 overflow-hidden rounded-xl">
        <Img src={me.data?.bannerUrl} className="h-full w-full" />
      </div>
      <div className="-mt-10 flex justify-center"><Avatar src={me.data?.avatarUrl} size={92} className="rounded-full border-4 border-background" /></div>
      <div className="flex flex-col gap-4 px-4 pt-4">
        <Field id="name" label="Pseudo affiché" value={f.displayName} maxLength={40} onChange={(e) => setF({ ...f, displayName: e.target.value })} />
        <label className="flex flex-col gap-1.5">
          <span className="text-label">Bio</span>
          <textarea value={f.bio} maxLength={160} rows={3} onChange={(e) => setF({ ...f, bio: e.target.value })} className="glass rounded-lg p-4 text-[15px] font-medium outline-none focus:ring-2 focus:ring-primary" />
          <span className="text-right text-caption text-ink-muted">{f.bio.length}/160</span>
        </label>
        <Field id="city" label="Ville" value={f.city} maxLength={60} onChange={(e) => setF({ ...f, city: e.target.value })} />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-label">Classe</legend>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(classLabel) as PlayerClassId[]).map((c) => (
              <button key={c} type="button" onClick={() => setF({ ...f, playerClass: c })} aria-pressed={f.playerClass === c} className={cx('h-12 rounded-pill font-bold', f.playerClass === c ? 'bg-primary text-white' : 'glass')}>{classLabel[c]}</button>
            ))}
          </div>
        </fieldset>
        {update.isError && <p className="text-caption font-semibold text-danger">{(update.error as Error).message}</p>}
      </div>
    </form>
  );
}
