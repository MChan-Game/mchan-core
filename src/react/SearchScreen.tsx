import { useEffect, useState } from 'react';
import { useMchan } from './context.js';
import type { LobbyPlayer } from './screens.js';
import { Avatar, Button } from './ui.js';

export interface SearchScreenProps {
  /** Jugadores buscando ahora mismo (incluido tú) */
  waiting: number;
  /** Mínimo para empezar (por defecto el del game.json, al menos 2) */
  min?: number;
  /** Cuándo arranca la partida (ms), si ya hay mínimo */
  startsAt?: number | null;
  /** Hasta cuándo seguimos buscando (ms) */
  until?: number;
  /** Quién está buscando (opcional, para enseñar avatares) */
  players?: Pick<LobbyPlayer, 'id' | 'alias' | 'avatar'>[];
  /** Se agotó la espera sin rivales */
  timedOut?: boolean;
  onCancel(): void;
  /** Volver a buscar tras agotar la espera */
  onRetry?(): void;
  /** Jugar con bots (solo si el game.json tiene matchmaking.bots) */
  onBots?(): void;
}

const seconds = (at: number | null | undefined, now: number) => (at ? Math.max(0, Math.ceil((at - now) / 1000)) : 0);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** «Busca Rivales»: espera común mientras el servidor junta jugadores de la instalación */
export function SearchScreen({ waiting, min, startsAt, until, players, timedOut, onCancel, onRetry, onBots }: SearchScreenProps) {
  const { t, manifest } = useMchan();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (timedOut) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timedOut]);
  const need = min ?? Math.max(2, manifest.players.min);
  const bots = manifest.matchmaking.bots && onBots;

  if (timedOut) {
    return (
      <div className="mc-screen mc-search">
        <h1 className="mc-title mc-center">{t('search.none')}</h1>
        <div className="mc-actions">
          {onRetry && (
            <Button variant="primary" block onClick={onRetry}>
              🔎 {t('search.again')}
            </Button>
          )}
          {bots && (
            <Button block onClick={onBots}>
              🤖 {t('search.bots')}
            </Button>
          )}
          <Button block variant="ghost" onClick={onCancel}>
            {t('shell.close')}
          </Button>
        </div>
      </div>
    );
  }

  const starts = seconds(startsAt, now);
  return (
    <div className="mc-screen mc-search" aria-live="polite">
      <div className="mc-search__radar" aria-hidden>
        <span />
        <span />
        <b>{manifest.icon}</b>
      </div>
      <h1 className="mc-title mc-center">{t('search.title')}</h1>
      <p className="mc-muted mc-center">{t('search.onboard')}</p>
      <div className="mc-card mc-center">
        <p className="mc-label">{t('search.count', { n: waiting, min: need })}</p>
        {players && players.length > 0 && (
          <div className="mc-search__people">
            {players.map((p) => (
              <span key={p.id} className="mc-rise" title={p.alias}>
                <Avatar value={p.avatar} size={36} />
              </span>
            ))}
          </div>
        )}
        {startsAt ? (
          <p className="mc-search__go">{t('search.startsIn', { s: starts })}</p>
        ) : (
          until && <p className="mc-small mc-muted">{t('search.left', { time: clock(seconds(until, now)) })}</p>
        )}
      </div>
      <div className="mc-actions">
        <Button block variant="ghost" onClick={onCancel}>
          {t('search.cancel')}
        </Button>
      </div>
    </div>
  );
}
