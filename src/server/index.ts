import { createHmac, timingSafeEqual } from 'node:crypto';
import { resultReportSchema, sessionSchema, PORTAL_API, type ResultReport, type Session } from '../contract/index.js';

/** SDK de servidor (Node): firmar y verificar sesiones y enviar resultados al portal */

const b64url = (buf: Buffer) => buf.toString('base64url');
const sign = (body: string, secret: string) => b64url(createHmac('sha256', secret).update(body).digest());

/** Firma una sesión (lo usa el portal) */
export function signSession(session: Session, secret: string): string {
  const body = b64url(Buffer.from(JSON.stringify(sessionSchema.parse(session))));
  return `${body}.${sign(body, secret)}`;
}

/** Verifica el token que el navegador manda al servidor del juego. null si es falso o ha caducado */
export function verifySession(token: string, secret: string): Session | null {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body, secret));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  try {
    const s = sessionSchema.parse(JSON.parse(Buffer.from(body, 'base64url').toString('utf8')));
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export interface PortalClientOptions {
  /** URL del portal, p. ej. http://portal:8080 */
  portalUrl: string;
  gameId: string;
  /** Clave del juego que solo conocen el juego y el portal */
  gameKey: string;
  fetch?: typeof fetch;
}

/** Cliente del portal para el servidor del juego */
export function createPortalClient(opts: PortalClientOptions) {
  const f = opts.fetch ?? fetch;
  return {
    /** Envía el resultado de una partida. Devuelve false si el portal no lo acepta */
    async reportResult(report: Omit<ResultReport, 'gameId'>): Promise<boolean> {
      const body = resultReportSchema.parse({ ...report, gameId: opts.gameId });
      try {
        const res = await f(opts.portalUrl + PORTAL_API.results(opts.gameId), {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${opts.gameKey}` },
          body: JSON.stringify(body),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
  };
}

export { createDuels, type BotPlan, type DuelFinish, type DuelRun, type Duels, type DuelsOptions } from './duels.js';
export { createMatchmaker, matchmakingOptions, type Matchmaker, type MatchmakerOptions, type SearchStatus } from './matchmaker.js';
