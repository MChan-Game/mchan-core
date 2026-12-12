// Pantalla compartida (tele/PC): no es jugador. Muestra código + QR y jugadores, empieza
// la partida y luego deja el sitio al juego (children) y a los resultados.
import type { ReactNode } from 'react';
import { joinUrl } from '../sdk/index.js';
import { useBadges } from './badges.js';
import { useMchan } from './context.js';
import { QrCode } from './qr.js';
import type { LobbyPlayer } from './screens.js';
import { Avatar, Button } from './ui.js';

export type SharedScreenPhase = 'lobby' | 'playing' | 'results';

export interface SharedScreenProps {
  /** Código de la sala */
  code: string;
  /** Jugadores conectados (los móviles) */
  players: LobbyPlayer[];
  /** Fase: en `lobby` se pinta la sala; en `playing`/`results`, los children */
  phase: SharedScreenPhase;
  /** Empezar la partida (solo la pantalla, si está conectada) */
  onStart(): void;
  /** ¿Conectada al servidor? Sin conexión no se puede empezar. Por defecto true */
  connected?: boolean;
  /** Anula la regla por defecto (mínimo de jugadores del game.json) */
  canStart?: boolean;
  /** Enlace del QR. Por defecto `joinUrl(code)` */
  joinUrl?: string;
  maxPlayers?: number;
  /** Ajustes u otro contenido en la sala de espera */
  aside?: ReactNode;
  /** Botón para cerrar la sala (opcional) */
  onClose?(): void;
  /** La partida (`playing`) o `<ResultsScreen>` (`results`) */
  children?: ReactNode;
}

export function SharedScreen({ code, players, phase, onStart, connected = true, canStart, joinUrl: url, maxPlayers, aside, onClose, children }: SharedScreenProps) {
  const { t, manifest, gameName } = useMchan();
  const badge = useBadges(players);
  if (phase !== 'lobby') return <div className="mc-shared mc-shared--game">{children}</div>;
  const link = url ?? joinUrl(code);
  const enough = canStart ?? players.length >= manifest.players.min;
  return (
    <div className="mc-screen mc-shared">
      <h1 className="mc-title mc-center">{gameName}</h1>
      <div className="mc-shared__grid">
        <section className="mc-card mc-center mc-shared__join">
          <p className="mc-label">{t('shared.scan')}</p>
          <QrCode value={link} label={t('shared.qr', { url: link })} />
          <p className="mc-label">{t('wait.code')}</p>
          <p className="mc-roomcode mc-shared__code">{code}</p>
          <p className="mc-small mc-muted mc-ellipsis">{link}</p>
        </section>
        <section className="mc-card">
          <p className="mc-label">{t('wait.players', { n: players.length, max: maxPlayers ?? manifest.players.max })}</p>
          {players.length === 0 ? (
            <p className="mc-muted mc-center">{t('shared.empty')}</p>
          ) : (
            <ul className="mc-list mc-shared__players">
              {players.map((p) => (
                <li key={p.id} className="mc-list__item mc-rise">
                  <span className="mc-avatar-wrap">
                    <Avatar value={p.avatar} size={40} badge={badge(p)} />
                    <span className={`mc-dot ${p.online === false ? 'is-off' : ''}`} aria-hidden />
                  </span>
                  <span className="mc-grow mc-ellipsis">
                    {p.isBot ? '🤖 ' : ''}
                    {p.alias}
                  </span>
                  {p.ready && <span className="mc-badge mc-badge--ok">{t('wait.ready')}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {aside}
      <div className="mc-actions mc-actions--sticky">
        {!connected && <p className="mc-muted mc-center">{t('shared.offline')}</p>}
        <Button variant="primary" block disabled={!connected || !enough} onClick={onStart}>
          {enough ? `▶ ${t('wait.start')}` : t('wait.needMore')}
        </Button>
        {onClose && (
          <Button variant="ghost" block onClick={onClose}>
            {t('shared.close')}
          </Button>
        )}
      </div>
    </div>
  );
}
