import { useEffect, useState, type ReactNode } from 'react';
import { LANG_NAMES } from '../i18n/index.js';
import { formatValue } from '../ranking/index.js';
import { fetchAchievements, fetchRanking } from '../sdk/index.js';
import type { RankingEntry, RankingScope } from '../contract/index.js';
import { useMchan, type Prefs } from './context.js';
import { Avatar, BottomSheet, Tabs } from './ui.js';

export type SheetKind = 'settings' | 'rules' | 'ranking' | 'achievements' | null;

/** Ajustes comunes: idioma, sonido y accesibilidad */
export function SettingsSheet({ open, onClose, children }: { open: boolean; onClose(): void; children?: ReactNode }) {
  const { t, lang, setLang, brand, prefs, setPrefs } = useMchan();
  const toggle = (k: keyof Prefs, label: string) => (
    <label className="mc-row mc-row--between">
      <span>{label}</span>
      <input type="checkbox" className="mc-switch" checked={prefs[k]} onChange={(e) => setPrefs({ [k]: e.target.checked })} />
    </label>
  );
  return (
    <BottomSheet open={open} title={t('settings.title')} onClose={onClose}>
      <p className="mc-label">{t('settings.language')}</p>
      <div className="mc-grid-2">
        {brand.languages.map((l) => (
          <button key={l} type="button" className={`mc-chip ${l === lang ? 'is-active' : ''}`} aria-pressed={l === lang} onClick={() => setLang(l)}>
            {LANG_NAMES[l]}
          </button>
        ))}
      </div>
      <div className="mc-stack-sm mc-mt">
        {toggle('sound', t('settings.sound'))}
        {toggle('music', t('settings.music'))}
        {toggle('reduceMotion', t('settings.reduceMotion'))}
        {toggle('highContrast', t('settings.highContrast'))}
      </div>
      {children && (
        <section className="mc-mt">
          <p className="mc-label">{t('settings.game')}</p>
          {children}
        </section>
      )}
    </BottomSheet>
  );
}

/** Reglas del juego (el contenido lo pone el juego) */
export function RulesSheet({ open, onClose, children }: { open: boolean; onClose(): void; children: ReactNode }) {
  const { t } = useMchan();
  return (
    <BottomSheet open={open} title={t('entry.rules')} onClose={onClose}>
      <div className="mc-prose">{children}</div>
    </BottomSheet>
  );
}

/** Ranking del juego: travesía (si la marca las usa), mes y global */
export function RankingSheet({ open, onClose, load = fetchRanking }: { open: boolean; onClose(): void; load?: typeof fetchRanking }) {
  const { t, lang, brand, manifest, session } = useMchan();
  const scopes: RankingScope[] = brand.features.voyages ? ['voyage', 'week', 'month', 'global'] : ['week', 'month', 'global'];
  const [scope, setScope] = useState<RankingScope>(scopes[0]!);
  const [rows, setRows] = useState<RankingEntry[] | null>(null);
  useEffect(() => {
    if (!open) return;
    setRows(null);
    let alive = true;
    void load(manifest.id, scope).then((r) => alive && setRows(r));
    return () => {
      alive = false;
    };
  }, [open, scope, manifest.id, load]);
  return (
    <BottomSheet open={open} title={t('ranking.title')} onClose={onClose}>
      <Tabs<RankingScope> value={scope} onChange={setScope} options={scopes.map((s) => ({ value: s, label: t(`ranking.${s}`) }))} />
      {rows === null && <p className="mc-muted mc-center">{t('common.loading')}</p>}
      {rows?.length === 0 && <p className="mc-muted mc-center">{t('ranking.empty')}</p>}
      <ol className="mc-list">
        {rows?.map((r, i) => (
          <li key={r.playerId} className={`mc-list__item ${r.playerId === session.session.playerId ? 'is-me' : ''}`}>
            <span className="mc-rank">{i + 1}</span>
            <Avatar value={r.avatar} size={32} badge={r.badge && { icon: r.badge.icon, label: r.badge.name[lang] }} />
            <span className="mc-grow mc-ellipsis">{r.playerId === session.session.playerId ? `${r.alias} (${t('ranking.you')})` : r.alias}</span>
            <b className="mc-num">{formatValue(manifest.ranking.type, r.value)}</b>
          </li>
        ))}
      </ol>
    </BottomSheet>
  );
}

/** Logros del juego, con los conseguidos marcados */
export function AchievementsSheet({ open, onClose, unlocked }: { open: boolean; onClose(): void; unlocked?: string[] }) {
  const { t, lang, manifest, session } = useMchan();
  const [have, setHave] = useState<string[]>(unlocked ?? []);
  useEffect(() => {
    if (open && !unlocked) void fetchAchievements(manifest.id, session.session.playerId).then(setHave);
  }, [open, unlocked, manifest.id, session.session.playerId]);
  return (
    <BottomSheet open={open} title={t('ach.title')} onClose={onClose}>
      <ul className="mc-grid-2">
        {manifest.achievements.map((a) => {
          const ok = (unlocked ?? have).includes(a.id);
          return (
            <li key={a.id} className={`mc-ach ${ok ? '' : 'is-locked'}`} title={ok ? undefined : t('ach.locked')}>
              <span className="mc-ach__icon">{ok ? a.icon : '🔒'}</span>
              <span>{a.name[lang]}</span>
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}
