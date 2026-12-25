import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DuelPlayer, DuelState } from '../contract/index.js';
import { formatValue } from '../ranking/index.js';
import { useMchan } from './context.js';
import { GameScreen, ResultsScreen, WaitingRoom, type ResultStats } from './screens.js';
import { SearchScreen } from './SearchScreen.js';
import { toast } from './toast.js';
import { Avatar } from './ui.js';

/** Duelo con sala (espera, partida o final) */
export type DuelRoom = Exclude<DuelState, { phase: 'search' }>;

export interface Duel {
  /** null = no hay duelo: enseña la entrada */
  state: DuelState | null;
  busy: boolean;
  /** Clave del jugador: el juego la manda al abrir su partida (`duels.begin(key)`) */
  key: string | null;
  quick(): void;
  create(options?: unknown): void;
  join(code: string): void;
  bots(options?: unknown): void;
  start(): void;
  setOptions(options: unknown): void;
  rematch(): void;
  retry(): void;
  leave(): void;
}

const POLL_MS = 1_000;

/**
 * Lleva el duelo en el navegador: entra, pregunta el estado cada segundo y sale.
 * `url`: ruta del servidor del juego que llama a `duels.handle(body)`. Un enlace `?join=CÓDIGO` entra solo.
 */
export function useDuel(url = '/api/duel'): Duel {
  const { t, session } = useMchan();
  const [state, setState] = useState<DuelState | null>(null);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  const live = useRef<{ key: string | null; sent: number; seen: number }>({ key: null, sent: 0, seen: 0 });
  const tr = useRef(t);
  tr.current = t;

  const reset = useCallback(() => {
    live.current.key = null;
    setKey(null);
    setState(null);
  }, []);

  const send = useCallback(
    async (body: Record<string, unknown>) => {
      const n = ++live.current.sent;
      const asked = live.current.key;
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const data = (await r.json().catch(() => ({}))) as { key?: string; state?: DuelState; error?: string };
        // Se salió mientras llegaba la respuesta, o ya hay una más nueva
        if (live.current.key !== asked || n < live.current.seen) return r.ok ? data : null;
        live.current.seen = n;
        if (r.ok && data.key && data.state) {
          live.current.key = data.key;
          setKey(data.key);
          setState(data.state);
          return data;
        }
        if (data.error === 'gone') {
          reset();
          toast(tr.current('duel.gone'));
        } else if (!r.ok && !asked) toast(tr.current(data.error === 'room' ? 'duel.noRoom' : data.error === 'full' ? 'duel.full' : 'common.error'));
      } catch {
        // Un corte breve durante el duelo se recupera solo en la siguiente vuelta
        if (!asked) toast(tr.current('common.error'));
      }
      return null;
    },
    [url, reset],
  );

  const enter = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true);
      const s = session.session;
      await send({ ...body, token: session.token, guest: { alias: s.alias, avatar: s.avatar } });
      setBusy(false);
    },
    [send, session],
  );
  const act = useCallback((action: string, extra?: Record<string, unknown>) => void (live.current.key && send({ action, key: live.current.key, ...extra })), [send]);

  useEffect(() => {
    if (!key) return;
    const id = setInterval(() => act('state'), POLL_MS);
    // Al cerrar la página se avisa al rival sin esperar a que caduque
    const bye = () => navigator.sendBeacon?.(url, JSON.stringify({ action: 'leave', key }));
    window.addEventListener('pagehide', bye);
    return () => {
      clearInterval(id);
      window.removeEventListener('pagehide', bye);
    };
  }, [key, act, url]);

  // Enlace de invitación: entra una vez y limpia la dirección (también con el doble montaje de desarrollo)
  useEffect(() => {
    const at = new URL(location.href);
    const code = at.searchParams.get('join');
    if (!code) return;
    at.searchParams.delete('join');
    history.replaceState(null, '', at);
    void enter({ action: 'join', code });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useMemo<Duel>(
    () => ({
      state,
      busy,
      key,
      quick: () => void enter({ action: 'quick' }),
      create: (options) => void enter({ action: 'create', options }),
      join: (code) => void enter({ action: 'join', code }),
      bots: (options) => {
        // También sirve desde la búsqueda: deja la cola y juega ya
        act('leave');
        live.current.key = null;
        void enter({ action: 'bots', options });
      },
      start: () => act('start'),
      setOptions: (options) => act('options', { options }),
      rematch: () => act('rematch'),
      retry: () => act('retry'),
      leave: () => {
        act('leave');
        reset();
      },
    }),
    [state, busy, key, enter, act, reset],
  );
}

export interface DuelScreensProps {
  duel: Duel;
  /** La partida propia. Se monta de nuevo en cada ronda; al terminar, el servidor del juego llama a `run.finish` */
  renderGame(room: DuelRoom): ReactNode;
  /** Ajustes del reto para el anfitrión en la sala de espera */
  settings?: ReactNode;
  /** Lo que verán los dos en la espera (p. ej. el modo elegido) */
  about?: ReactNode;
  /** Estadísticas de cada jugador para los resultados */
  stats?(room: DuelRoom): ResultStats;
  shareText?(room: DuelRoom, me: DuelPlayer): string;
}

/** Todo el duelo menos la partida: búsqueda, sala, marcador del rival, espera y resultados */
export function DuelScreens({ duel, renderGame, settings, about, stats, shareText }: DuelScreensProps) {
  const { t, manifest, session } = useMchan();
  const { state } = duel;
  if (!state) return null;

  if (state.phase === 'search') {
    const at = (ms: number | null) => (ms === null ? null : Date.now() + ms);
    return (
      <SearchScreen
        waiting={state.waiting}
        min={2}
        startsAt={at(state.startsIn)}
        until={at(state.left) ?? undefined}
        timedOut={state.timedOut}
        onCancel={duel.leave}
        onRetry={duel.retry}
        onBots={() => duel.bots()}
      />
    );
  }

  const me = state.players.find((p) => p.id === state.me)!;
  const rival = state.players.find((p) => p.id !== state.me);

  if (state.phase === 'lobby') {
    return (
      <WaitingRoom
        code={state.code}
        meId={state.me}
        isHost={state.host === state.me}
        players={state.players.map((p) => ({ id: p.id, alias: p.alias, avatar: p.avatar, isBot: p.isBot, online: p.online, isHost: p.id === state.host, ready: true }))}
        canStart={state.players.length === 2}
        maxPlayers={2}
        settings={settings}
        aside={
          <>
            {about}
            {!rival && <p className="mc-muted mc-center">{t('duel.rivalWaiting')}</p>}
          </>
        }
        onStart={duel.start}
        onLeave={duel.leave}
      />
    );
  }

  if (state.phase === 'playing') {
    return (
      <GameScreen onExit={duel.leave}>
        {rival && <DuelBar rival={rival} />}
        {me.done && rival ? (
          <div className="mc-screen mc-duel-wait" aria-live="polite">
            <p className="mc-title mc-center">{t('duel.waiting', { name: rival.alias })}</p>
            <div className="mc-duel-vs">
              {[me, rival].map((p) => (
                <div key={p.id} className="mc-card mc-center">
                  <Avatar value={p.avatar} size={56} />
                  <b className="mc-ellipsis">{p.alias}</b>
                  <strong className="mc-duel-vs__score">{formatValue(manifest.ranking.type, p.score)}</strong>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div key={state.round} className="mc-duel-game">
            {renderGame(state)}
          </div>
        )}
      </GameScreen>
    );
  }

  const order = [...state.players].sort((a, b) => (a.position ?? 9) - (b.position ?? 9));
  const tie = order.length === 2 && order[0]!.position === order[1]!.position;
  const votes = state.players.filter((p) => p.again).length;
  // El invitado del servidor lleva un id propio: para los resultados, la fila propia es la de la sesión
  const rowId = (id: string) => (id === state.me ? session.session.playerId : id);
  const table = stats?.(state);
  return (
    <ResultsScreen
      ranking={order.map((p) => ({ id: rowId(p.id), alias: p.alias, avatar: p.avatar, value: p.score, position: p.position }))}
      achievements={me.achievements ?? []}
      stats={table}
      highlights={[tie ? `🤝 ${t('duel.tie')}` : `🏆 ${t('results.winner', { name: order[0]!.alias })}`, ...(rival?.left ? [`🚪 ${t('duel.left', { name: rival.alias })}`] : [])]}
      shareText={shareText?.(state, me)}
      rematchLabel={votes && !rival?.isBot ? t('duel.rematchVotes', { n: votes }) : undefined}
      onRematch={state.canRematch ? duel.rematch : undefined}
      onBack={duel.leave}
    />
  );
}

/** Marcador del rival, siempre a la vista durante la partida */
function DuelBar({ rival }: { rival: DuelPlayer }) {
  const { t, manifest } = useMchan();
  return (
    <div className="mc-duel-bar">
      <Avatar value={rival.avatar} size={28} />
      <b className="mc-grow mc-ellipsis">{rival.alias}</b>
      <span className="mc-small mc-muted">{t(rival.done ? 'duel.done' : 'duel.playing')}</span>
      <strong className="mc-num">{formatValue(manifest.ranking.type, rival.score)}</strong>
    </div>
  );
}
