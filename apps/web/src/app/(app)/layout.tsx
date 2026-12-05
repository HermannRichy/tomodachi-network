import { Veille } from '@/components/glass';
import { GooNav, Rail } from '@/components/nav';
import { Aside } from '@/components/aside';
import { Blobs } from '@/components/ui';

// Écrans de l'app : barre latérale sur ordinateur, bouton-goutte sur téléphone.
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1200px]">
      <Blobs />
      <Rail />
      <main className="relative min-w-0 flex-1 pb-32 lg:max-w-[640px] lg:pb-12">{children}</main>
      <Aside />
      <GooNav />
      <Veille />
    </div>
  );
}
