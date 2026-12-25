import { createContext, useCallback, useContext, useState, type FormEvent, type ReactNode } from 'react';
import { backToPortal, fetchRanking } from '../sdk/index.js';
import { formatValue } from '../ranking/index.js';
import { useMchan } from './context.js';
import { useBadges } from './badges.js';
import { shareHeadline, shareValue } from '../share/card.js';
import { ShareSheet } from './ShareSheet.js';
import { AchievementsSheet, RankingSheet, RulesSheet, SettingsSheet, type SheetKind } from './sheets.js';
import { Avatar, BrandLogo, Button } from './ui.js';
import { Toaster } from './toast.js';

const ShellCtx = createContext<{ open(kind: SheetKind): void }>({ open: () => undefined });
/** Abre una hoja común (ajustes, reglas, ranking, logros) desde cualquier pantalla */
export const useShell = () => useContext(ShellCtx);

export interface GameShellProps {
  /** Reglas del juego para «Cómo se juega» */
  rules: ReactNode;
  /** Logros ya conseguidos (si no, se piden al portal) */
  unlocked?: string[];
  /** Fuente del ranking (por defecto el portal) */
  loadRanking?: typeof fetchRanking;
  /** Oculta la cabecera (durante la partida la sustituye la barra de GameScreen) */
  hideHeader?: boolean;
  /** Botones propios del juego en la cabecera, antes de Ajustes (p. ej. amigos) */
  headerExtra?: ReactNode;
  /** Opciones propias del juego dentro de Ajustes (tapete, dados…) */
  settings?: ReactNode;
  children: ReactNode;
}

/** Envoltorio común de todos los juegos: cabecera, hojas inferiores y zona segura del móvil */
export function GameShell({ rules, unlocked, loadRanking, hideHeader, headerExtra, settings, children }: GameShellProps) {
  const { t } = useMchan();
  const [sheet, setSheet] = useState<SheetKind>(null);
  const close = () => setSheet(null);
  return (
    <ShellCtx.Provider value={{ open: setSheet }}>
      <div className="mc-shell">
        {!hideHeader && (
          <header className="mc-header">
            <button type="button" className="mc-icon-btn" onClick={backToPortal} aria-label={t('shell.back')} title={t('shell.back')}>
              ←
            </button>
            <BrandLogo className="mc-header__logo" />
            {headerExtra}
            <button type="button" className="mc-icon-btn" onClick={() => setSheet('settings')} aria-label={t('shell.settings')} title={t('shell.settings')}>
              ⚙
            </button>
          </header>
        )}
        <main className="mc-main">{children}</main>
        <Toaster />
      </div>
      <SettingsSheet open={sheet === 'settings'} onClose={close}>
        {settings}
      </SettingsSheet>
      <RulesSheet open={sheet === 'rules'} onClose={close}>
        {rules}
      </RulesSheet>
      <RankingSheet open={sheet === 'ranking'} onClose={close} load={loadRanking} />
      <AchievementsSheet open={sheet === 'achievements'} onClose={close} unlocked={unlocked} />
    </ShellCtx.Provider>
  );
}

export interface EntryScreenProps {
  /** Imagen o ilustración de portada */
  cover?: ReactNode;
  onQuick?(): void;
  onCreate?(): void;
  onJoin?(code: string): void;
  onSolo?(): void;
  /** Deshabilita los botones mientras se conecta */
  busy?: boolean;
  /** Longitud de los códigos de sala */
  codeLength?: number;
  /** Sustituye la tarjeta del jugador (p. ej. elegir nombre y avatar si no hay sesión del portal) */
  player?: ReactNode;
  /** Botones extra del juego, debajo de los modos comunes (p. ej. partida relámpago, torneo) */
  extraActions?: ReactNode;
  /** Paneles extra del juego al final (p. ej. salas públicas) */
  extra?: ReactNode;
}

/** Pantalla de entrada: igual en todos los juegos. Solo se muestran los modos del manifest con acción */
export function EntryScreen({ cover, onQuick, onCreate, onJoin, onSolo, busy, codeLength = 6, player, extraActions, extra }: EntryScreenProps) {
  const { t, lang, manifest, gameName, session } = useMchan();
  const shell = useShell();
  const [code, setCode] = useState('');
  const has = (m: (typeof manifest.modes)[number], fn?: unknown) => manifest.modes.includes(m) && !!fn;
  const join = (e: FormEvent) => {
    e.preventDefault();
    if (code.length === codeLength) onJoin?.(code);
  };
  const { min, max } = manifest.players;

  return (
    <div className="mc-screen mc-entry">
      <div className={`mc-entry__cover${cover ? ' mc-entry__cover--logo' : ''}`}>{cover ?? <span className="mc-entry__icon">{manifest.icon}</span>}</div>
      <div className="mc-center">
        <h1 className="mc-title">{gameName}</h1>
        <p className="mc-muted">{manifest.description[lang]}</p>
        <p className="mc-small mc-muted">{min === max ? t(min === 1 ? 'entry.onePlayer' : 'entry.playersN', { n: min }) : t('entry.players', { min, max })}</p>
      </div>

      {player ?? (
        <div className="mc-player">
          <Avatar value={session.session.avatar} />
          <div className="mc-grow">
            <span className="mc-small mc-muted">{t('entry.playingAs')}</span>
            <b className="mc-ellipsis">{session.session.alias}</b>
          </div>
        </div>
      )}

      <div className="mc-actions">
        {has('quick', onQuick) && (
          <Button variant="primary" block disabled={busy} onClick={onQuick}>
            🔎 {t('entry.quick')}
          </Button>
        )}
        {has('create', onCreate) && (
          <Button block disabled={busy} onClick={onCreate}>
            ➕ {t('entry.create')}
          </Button>
        )}
        {has('join', onJoin) && (
          <form className="mc-join" onSubmit={join}>
            <input
              className="mc-input mc-code"
              value={code}
              inputMode="text"
              autoCapitalize="characters"
              maxLength={codeLength}
              placeholder={t('entry.joinPh')}
              aria-label={t('entry.join')}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
            <Button type="submit" disabled={busy || code.length !== codeLength}>
              {t('entry.joinGo')}
            </Button>
          </form>
        )}
        {has('solo', onSolo) && (
          <Button block disabled={busy} onClick={onSolo}>
            🤖 {t('entry.solo')}
          </Button>
        )}
        {extraActions}
      </div>

      <nav className="mc-quicklinks">
        <button type="button" onClick={() => shell.open('rules')}>
          <span aria-hidden>📖</span>
          {t('entry.rules')}
        </button>
        <button type="button" onClick={() => shell.open('ranking')}>
          <span aria-hidden>🏆</span>
          {t('entry.ranking')}
        </button>
        {manifest.achievements.length > 0 && (
          <button type="button" onClick={() => shell.open('achievements')}>
            <span aria-hidden>🏅</span>
            {t('entry.achievements')}
          </button>
        )}
      </nav>
      {extra}
    </div>
  );
}

export interface LobbyPlayer {
  id: string;
  /** Id del jugador en el portal, si `id` es propio del juego (para enseñar su insignia) */
  portalId?: string;
  alias: string;
  avatar: string;
  isHost?: boolean;
  ready?: boolean;
  isBot?: boolean;
  /** Conectado ahora mismo (por defecto sí) */
  online?: boolean;
  /** Línea extra bajo el nombre (p. ej. personaje del bot) */
  subtitle?: ReactNode;
}

export interface WaitingRoomProps {
  code: string;
  players: LobbyPlayer[];
  isHost: boolean;
  onStart(): void;
  onLeave(): void;
  /** Formulario de ajustes de la sala (lo pone el juego; solo lo ve el anfitrión) */
  settings?: ReactNode;
  /** Enlace para invitar; por defecto la URL actual con ?join=CODE */
  shareUrl?: string;
  /** Id del jugador local (se marca como «Tú») */
  meId?: string;
  /** Botón «Listo» para quien no es anfitrión */
  myReady?: boolean;
  onToggleReady?(): void;
  /** El anfitrión puede quitar jugadores (bots) */
  onRemove?(id: string): void;
  /** Condición propia para empezar (por defecto: mínimo de jugadores) */
  canStart?: boolean;
  /** Máximo de jugadores si no es el de game.json */
  maxPlayers?: number;
  /** Botones extra del anfitrión (p. ej. añadir bot) */
  extraActions?: ReactNode;
  /** Panel lateral (chat, espectadores) */
  aside?: ReactNode;
}

/** Sala de espera común: código, invitar, jugadores y empezar */
export function WaitingRoom({ code, players, isHost, onStart, onLeave, settings, shareUrl, meId, myReady, onToggleReady, onRemove, canStart, maxPlayers, extraActions, aside }: WaitingRoomProps) {
  const { t, manifest, gameName } = useMchan();
  const badge = useBadges(players);
  const [copied, setCopied] = useState(false);
  const enough = canStart ?? players.length >= manifest.players.min;
  const url = shareUrl ?? `${location.origin}${location.pathname}?join=${code}`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: gameName, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* cancelado */
    }
  };
  return (
    <div className="mc-screen">
      <h1 className="mc-title mc-center">{t('wait.title')}</h1>
      <div className="mc-card mc-center">
        <p className="mc-label">{t('wait.code')}</p>
        <p className="mc-roomcode">{code}</p>
        <Button onClick={() => void share()}>🔗 {copied ? t('wait.copied') : t('wait.share')}</Button>
      </div>

      <section className="mc-card">
        <p className="mc-label">{t('wait.players', { n: players.length, max: maxPlayers ?? manifest.players.max })}</p>
        <ul className="mc-list">
          {players.map((p) => (
            <li key={p.id} className={`mc-list__item mc-rise ${p.id === meId ? 'is-me' : ''}`}>
              <span className="mc-avatar-wrap">
                <Avatar value={p.avatar} size={36} badge={badge(p)} />
                <span className={`mc-dot ${p.online === false ? 'is-off' : ''}`} aria-hidden />
              </span>
              <span className="mc-grow">
                <span className="mc-ellipsis">
                  {p.isBot ? '🤖 ' : ''}
                  {p.alias}
                  {p.id === meId && <span className="mc-muted"> ({t('ranking.you')})</span>}
                </span>
                {p.subtitle && <span className="mc-small mc-muted">{p.subtitle}</span>}
              </span>
              {p.isHost && <span className="mc-badge">{t('wait.host')}</span>}
              {!p.isHost && p.ready && <span className="mc-badge mc-badge--ok">{t('wait.ready')}</span>}
              {isHost && onRemove && !p.isHost && (
                <button type="button" className="mc-icon-btn mc-icon-btn--sm" onClick={() => onRemove(p.id)} aria-label={`✕ ${p.alias}`}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {isHost && settings && (
        <section className="mc-card">
          <p className="mc-label">{t('wait.settings')}</p>
          {settings}
        </section>
      )}

      {aside}

      <div className="mc-actions mc-actions--sticky">
        {isHost && extraActions}
        {isHost ? (
          <Button variant="primary" block disabled={!enough} onClick={onStart}>
            {enough ? `▶ ${t('wait.start')}` : t('wait.needMore')}
          </Button>
        ) : (
          <>
            {onToggleReady && (
              <Button variant={myReady ? 'secondary' : 'primary'} block onClick={onToggleReady}>
                {myReady ? t('wait.notReady') : `✓ ${t('wait.ready')}`}
              </Button>
            )}
            <p className="mc-muted mc-center">{t('wait.waitingHost')}</p>
          </>
        )}
        <Button variant="ghost" block onClick={onLeave}>
          {t('wait.leave')}
        </Button>
      </div>
    </div>
  );
}

/** Pantalla de partida: barra mínima común y el resto libre para el juego */
export function GameScreen({ onExit, title, children }: { onExit(): void; title?: ReactNode; children: ReactNode }) {
  const { t, prefs, setPrefs } = useMchan();
  const shell = useShell();
  return (
    <div className="mc-game">
      <div className="mc-gamebar">
        <button type="button" className="mc-icon-btn" onClick={onExit} aria-label={t('shell.exit')} title={t('shell.exit')}>
          ✕
        </button>
        <div className="mc-grow mc-center mc-ellipsis">{title}</div>
        <button type="button" className="mc-icon-btn" onClick={() => setPrefs({ sound: !prefs.sound })} aria-label={t('shell.sound')} aria-pressed={prefs.sound}>
          {prefs.sound ? '🔊' : '🔇'}
        </button>
        <button type="button" className="mc-icon-btn" onClick={() => shell.open('settings')} aria-label={t('shell.settings')}>
          ⚙
        </button>
      </div>
      <div className="mc-game__area">{children}</div>
    </div>
  );
}

export interface ResultRow {
  id: string;
  /** Id del jugador en el portal, si `id` es propio del juego (para enseñar su insignia) */
  portalId?: string;
  alias: string;
  avatar: string;
  /** Valor en el ranking del juego (puntos, tiempo…) */
  value?: number;
  /** Puesto, si no es el de la lista: en equipos o empates varios comparten el 1 */
  position?: number;
  /** Cambio de ELO o de puntos */
  delta?: number;
}

/** Resultados comunes: podio, puntos, logros, revancha y volver */
/** Tabla de estadísticas de la partida: el juego da las columnas y los valores; el core la pinta */
export interface ResultStats {
  columns: string[];
  rows: { id: string; alias: string; values: (string | number)[] }[];
}

/** Bloque plegable común «Ver detalles»: destacados y estadísticas */
function ResultDetails({ stats, highlights }: { stats?: ResultStats; highlights?: string[] }) {
  const { t } = useMchan();
  if (!stats?.rows.length && !highlights?.length) return null;
  return (
    <details className="mc-card mc-details">
      <summary className="mc-details__summary">{t('results.details')}</summary>
      {highlights && highlights.length > 0 && (
        <>
          <p className="mc-label">{t('results.highlights')}</p>
          <ul className="mc-highlights">
            {highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </>
      )}
      {stats && stats.rows.length > 0 && (
        <>
          <p className="mc-label">{t('results.stats')}</p>
          {/* Móvil: una tarjeta por jugador; pantallas anchas: tabla */}
          <ul className="mc-statcards">
            {stats.rows.map((r) => (
              <li key={r.id} className="mc-statcard">
                <b className="mc-ellipsis">{r.alias}</b>
                <dl>
                  {stats.columns.map((c, i) => (
                    <div key={c}>
                      <dt>{c}</dt>
                      <dd>{r.values[i]}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th scope="col" />
                  {stats.columns.map((c) => (
                    <th key={c} scope="col">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.rows.map((r) => (
                  <tr key={r.id}>
                    <th scope="row" className="mc-ellipsis">{r.alias}</th>
                    {r.values.map((v, i) => (
                      <td key={i}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </details>
  );
}

export function ResultsScreen({
  ranking,
  achievements = [],
  onRematch,
  onBack,
  rematchLabel,
  stats,
  highlights,
  shareText,
  headline: title,
  children,
}: {
  ranking: ResultRow[];
  achievements?: string[];
  onRematch?(): void;
  onBack(): void;
  /** Texto del botón de revancha (p. ej. con votos «Revancha 2/3») */
  rematchLabel?: string;
  /** Estadísticas por jugador (se muestran plegadas en «Ver detalles») */
  stats?: ResultStats;
  /** Momentos destacados, ya traducidos (p. ej. «Mayor mentiroso: Inti») */
  highlights?: string[];
  /** Texto para el botón común «Compartir resultado» */
  shareText?: string;
  /** Frase de arriba en lugar de «¡X gana!» (p. ej. en un empate) */
  headline?: string;
  /** Extras del juego que no encajan en lo anterior (úsalo lo menos posible) */
  children?: ReactNode;
}) {
  const { t, lang, manifest, session, gameName } = useMchan();
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const isMe = (r: ResultRow) => (r.portalId ?? r.id) === session.session.playerId;
  const myIndex = ranking.findIndex(isMe);
  const mine = ranking[myIndex];
  const place = mine?.position ?? myIndex + 1;
  const share = async () => {
    // Quien ha jugado comparte su imagen; un espectador o la tele, solo el texto
    if (mine) return setSharing(true);
    if (!shareText) return;
    try {
      if (navigator.share) await navigator.share({ title: gameName, text: shareText });
      else {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* cancelado */
    }
  };
  const badge = useBadges(ranking);
  const headline = shareHeadline(place, ranking.length);
  // La unidad del game.json está en español: en otros idiomas solo valen las abreviaturas («m»)
  const unit = manifest.ranking.type === 'highscore' && manifest.ranking.unit && (lang === 'es' || manifest.ranking.unit.length <= 2) ? manifest.ranking.unit : '';
  const closeShare = useCallback(() => setSharing(false), []);
  const winner = ranking[0];
  const podium = [ranking[1], ranking[0], ranking[2]];
  const won = manifest.achievements.filter((a) => achievements.includes(a.id));
  return (
    <div className="mc-screen">
      <h1 className="mc-title mc-center">{t('results.title')}</h1>
      {winner && <p className="mc-center mc-winner">{title ?? `🏆 ${t('results.winner', { name: winner.alias })}`}</p>}
      <div className="mc-podium">
        {podium.map((p, i) =>
          p ? (
            <div key={p.id} className={`mc-podium__step mc-podium__step--${p.position ?? [2, 1, 3][i]}`}>
              <Avatar value={p.avatar} size={[44, 56, 40][i]} badge={badge(p)} />
              <span className="mc-ellipsis">{p.alias}</span>
              <span className="mc-podium__block">{p.position ?? [2, 1, 3][i]}</span>
            </div>
          ) : (
            <div key={i} />
          ),
        )}
      </div>
      <ol className="mc-list mc-card">
        {ranking.map((r, i) => (
          <li key={r.id} className={`mc-list__item ${isMe(r) ? 'is-me' : ''}`}>
            <span className="mc-rank">{r.position ?? i + 1}</span>
            <Avatar value={r.avatar} size={32} badge={badge(r)} />
            <span className="mc-grow mc-ellipsis">{r.alias}</span>
            {r.value !== undefined && <b className="mc-num">{formatValue(manifest.ranking.type, r.value)}</b>}
            {r.delta !== undefined && <span className={`mc-delta ${r.delta >= 0 ? 'is-up' : 'is-down'}`}>{r.delta >= 0 ? `+${r.delta}` : r.delta}</span>}
          </li>
        ))}
      </ol>
      {children}
      <ResultDetails stats={stats} highlights={highlights} />
      {won.length > 0 && (
        <section className="mc-card">
          <p className="mc-label">{t('results.achievements')}</p>
          <ul className="mc-grid-2">
            {won.map((a) => (
              <li key={a.id} className="mc-ach mc-pop">
                <span className="mc-ach__icon">{a.icon}</span>
                <span>{a.name[lang]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mc-actions mc-actions--sticky">
        {onRematch && (
          <Button variant="primary" block onClick={onRematch}>
            🔁 {rematchLabel ?? t('results.rematch')}
          </Button>
        )}
        {shareText && (
          <Button variant="ghost" block onClick={() => void share()}>
            📤 {copied ? t('wait.copied') : t('results.share')}
          </Button>
        )}
        <Button block onClick={onBack}>
          {t('results.back')}
        </Button>
      </div>
      {mine && (
        <ShareSheet
          open={sharing}
          onClose={closeShare}
          text={shareText}
          card={{
            alias: mine.alias,
            avatar: mine.avatar,
            badge: badge(mine)?.icon,
            headline: t(`share.${headline}`, { n: place }),
            value: shareValue(manifest.ranking.type, mine.value, unit),
            achievements: won.map((a) => ({ icon: a.icon, name: a.name[lang] })),
            celebrate: headline !== 'place',
          }}
        />
      )}
    </div>
  );
}
