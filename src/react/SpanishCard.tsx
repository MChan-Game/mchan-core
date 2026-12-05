// mchan-art: dibujo propio de la baraja española (palos, pintas y figuras). Arte del juego, no interfaz
import type { SpanishSuit as Suit } from '../cards/spanish.js';

const PAPER = '#fbf4e2';
const INK = '#2a1a10';

/** Símbolo de cada palo, centrado en (0,0) y de unas 16 unidades de alto */
function Pip({ suit }: { suit: Suit }) {
  switch (suit) {
    case 'oros':
      return (
        <g>
          <circle r="7.2" fill="#d9a521" stroke={INK} strokeWidth="0.8" />
          <circle r="5.2" fill="#f2c94c" stroke="#9c6b0e" strokeWidth="0.6" />
          <circle r="2.2" fill="#c0392b" stroke="#9c6b0e" strokeWidth="0.5" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle key={a} r="0.7" cx={3.7 * Math.cos((a * Math.PI) / 180)} cy={3.7 * Math.sin((a * Math.PI) / 180)} fill="#9c6b0e" />
          ))}
        </g>
      );
    case 'copas':
      return (
        <g stroke={INK} strokeWidth="0.7" strokeLinejoin="round">
          <path d="M-6 -7 h12 c0 6 -3 8.5 -6 8.5 s-6 -2.5 -6 -8.5z" fill="#e0a92a" />
          <path d="M-6 -7 h12 l-0.6 2 h-10.8z" fill="#c0392b" />
          <path d="M-1 1.5 h2 v3 h-2z" fill="#e0a92a" />
          <path d="M-4.5 4.5 h9 l1 3 h-11z" fill="#c0392b" />
        </g>
      );
    case 'espadas':
      return (
        <g stroke={INK} strokeWidth="0.6" strokeLinejoin="round">
          <path d="M-1.6 -8.5 L0 -10 L1.6 -8.5 V3 H-1.6z" fill="#5b8fd6" />
          <path d="M-0.3 -8.5 V3" stroke="#d6e4f7" strokeWidth="0.6" />
          <path d="M-5.5 3 Q0 1.5 5.5 3 Q0 5.5 -5.5 3z" fill="#e0a92a" />
          <rect x="-1.1" y="4.2" width="2.2" height="4.3" fill="#7a3e14" />
          <circle cy="9.4" r="1.4" fill="#e0a92a" />
        </g>
      );
    case 'bastos':
      return (
        <g stroke={INK} strokeWidth="0.6" strokeLinejoin="round">
          <path d="M-1.6 9 C-2.2 3 -3.2 -2 -3.6 -6 C-3.9 -9 3.9 -9 3.6 -6 C3.2 -2 2.2 3 1.6 9z" fill="#5f9e3a" />
          <path d="M-1.6 9 C-2 4 -2.4 1 -2.6 -1 L2.6 -1 C2.4 1 2 4 1.6 9z" fill="#8b5a2b" />
          {[
            [-2.4, -5],
            [2.2, -3],
            [-1.6, 2],
            [1.5, 5],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="0.9" fill="#3d6b22" />
          ))}
        </g>
      );
  }
}

/** Posición de los símbolos para cada número (caja 60 × 90) */
const LAYOUT: Record<number, [number, number][]> = {
  2: [[30, 26], [30, 64]],
  3: [[30, 22], [30, 45], [30, 68]],
  4: [[19, 26], [41, 26], [19, 64], [41, 64]],
  5: [[19, 24], [41, 24], [30, 45], [19, 66], [41, 66]],
  6: [[19, 22], [41, 22], [19, 45], [41, 45], [19, 68], [41, 68]],
  7: [[19, 20], [41, 20], [30, 33], [19, 47], [41, 47], [19, 70], [41, 70]],
};

/** Figuras dibujadas con formas sencillas: sota (paje), caballo y rey */
function Figure({ rank, suit }: { rank: number; suit: Suit }) {
  const robe = { oros: '#c0392b', copas: '#2e6fb7', espadas: '#c0392b', bastos: '#2e6fb7' }[suit];
  const trim = '#e0a92a';
  if (rank === 11) {
    return (
      <g stroke={INK} strokeWidth="0.7" strokeLinejoin="round">
        {/* Caballo */}
        <path d="M14 70 L16 52 Q18 44 26 44 L38 44 Q44 40 44 33 L48 30 L50 36 L46 40 L46 52 L44 70 H40 L40 56 H22 L20 70z" fill="#a46a3a" />
        <path d="M44 33 L42 28 L46 30z" fill="#a46a3a" />
        {/* Jinete */}
        <path d="M24 44 L26 30 Q30 26 34 30 L36 44z" fill={robe} />
        <circle cx="30" cy="24" r="4" fill="#f1c9a0" />
        <path d="M26 21 Q30 16 34 21z" fill={trim} />
        <g transform="translate(40 30) scale(0.55)">
          <Pip suit={suit} />
        </g>
      </g>
    );
  }
  const king = rank === 12;
  return (
    <g stroke={INK} strokeWidth="0.7" strokeLinejoin="round">
      {/* Túnica, manto y cabeza */}
      <path d="M20 76 L22 40 Q30 34 38 40 L40 76z" fill={robe} />
      <path d="M22 40 Q30 46 38 40 L39 50 Q30 56 21 50z" fill={trim} />
      <path d="M26 76 V58 M34 76 V58" stroke={trim} strokeWidth="1.2" />
      <circle cx="30" cy="30" r="5.5" fill="#f1c9a0" />
      {king ? (
        <path d="M24 26 L25 19 L28 23 L30 17 L32 23 L35 19 L36 26z" fill={trim} />
      ) : (
        <path d="M24 28 Q30 19 36 28 L38 27 Q30 15 22 27z" fill={robe} />
      )}
      {king && <path d="M26 34 Q30 40 34 34" fill="#7a4a2a" />}
      <g transform="translate(42 50) scale(0.7)">
        <Pip suit={suit} />
      </g>
    </g>
  );
}

/** Cortes del marco («pintas»): oros ninguno, copas uno, espadas dos, bastos tres */
const GAPS: Record<Suit, number> = { oros: 0, copas: 1, espadas: 2, bastos: 3 };
const LABEL: Record<number, string> = { 10: '10', 11: '11', 12: '12' };

/** Carta completa en SVG */
/** Carta de la baraja española en SVG (60×90); ocupa todo su contenedor */
export function SpanishCard({ suit, rank }: { suit: Suit; rank: number }) {
  const gaps = Array.from({ length: GAPS[suit] }, (_, i) => 22 + i * 6);
  const label = LABEL[rank] ?? String(rank);
  return (
    <svg viewBox="0 0 60 90" className="h-full w-full" aria-hidden>
      <rect x="0.5" y="0.5" width="59" height="89" rx="5" fill={PAPER} stroke={INK} strokeWidth="1" />
      {/* Marco interior con las pintas */}
      <rect x="5" y="6" width="50" height="78" rx="2" fill="none" stroke="#b03a2e" strokeWidth="0.8" />
      {gaps.map((x) => (
        <g key={x}>
          <rect x={x} y="5" width="3" height="2" fill={PAPER} />
          <rect x={x} y="83" width="3" height="2" fill={PAPER} />
        </g>
      ))}
      <text x="3.2" y="5.6" fontSize="6" fontWeight="700" fill={INK} fontFamily="Georgia, serif">
        {label}
      </text>
      <text x="56.8" y="88.6" fontSize="6" fontWeight="700" fill={INK} fontFamily="Georgia, serif" textAnchor="end">
        {label}
      </text>
      {rank === 1 ? (
        <g transform="translate(30 45) scale(2.4)">
          <Pip suit={suit} />
        </g>
      ) : rank >= 10 ? (
        <Figure rank={rank} suit={suit} />
      ) : (
        LAYOUT[rank].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${rank > 5 ? 0.85 : 1})`}>
            <Pip suit={suit} />
          </g>
        ))
      )}
    </svg>
  );
}
