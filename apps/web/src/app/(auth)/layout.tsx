import { Blobs } from '@/components/ui';

// Accueil, connexion, inscription, onboarding : une colonne centrée.
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
      <Blobs variant={1} />
      {children}
    </div>
  );
}
