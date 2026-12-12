import { useEffect, useState } from 'react';
import type { PlayerBadge } from '../contract/index.js';
import { fetchBadges } from '../sdk/index.js';
import { useMchan } from './context.js';

/**
 * Insignias de los jugadores de una lista. Las pide al portal cuando cambia quién está
 * y devuelve la de cada uno lista para `<Avatar badge={…} />`.
 */
export function useBadges(players: { id: string; portalId?: string; isBot?: boolean }[]) {
  const { lang } = useMchan();
  const [badges, setBadges] = useState<Record<string, PlayerBadge>>({});
  const key = [...new Set(players.filter((p) => !p.isBot).map((p) => p.portalId ?? p.id))].sort().join(',');
  useEffect(() => {
    let alive = true;
    void fetchBadges(key ? key.split(',') : []).then((b) => alive && setBadges(b));
    return () => {
      alive = false;
    };
  }, [key]);
  return (p: { id: string; portalId?: string }) => {
    const b = badges[p.portalId ?? p.id];
    return b && { icon: b.icon, label: b.name[lang] };
  };
}
