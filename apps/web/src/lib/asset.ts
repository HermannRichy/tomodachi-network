// Les données de démo référencent leurs images en « asset:<nom> » ; l'API renvoie de vraies adresses.
export function src(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('asset:')) return `/demo/${url.slice(6)}.jpg`;
  return url;
}
export const badgeSrc = (icon: string) => `/badges/${icon}.webp`;
