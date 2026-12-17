import { Redirect } from 'expo-router';

/** La watchlist vit désormais dans le grimoire. */
export default function Watchlist() {
  return <Redirect href="/grimoire" />;
}
