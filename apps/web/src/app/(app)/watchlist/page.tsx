import { redirect } from 'next/navigation';

/** La watchlist vit désormais dans le grimoire. */
export default function WatchlistPage() {
  redirect('/grimoire');
}
