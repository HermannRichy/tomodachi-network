// Plein écran : watch party, appels, live, montée de niveau, modération.
export default function ImmersiveLayout({ children }: LayoutProps<'/'>) {
  return <div className="relative mx-auto flex min-h-dvh w-full max-w-[640px] flex-col">{children}</div>;
}
