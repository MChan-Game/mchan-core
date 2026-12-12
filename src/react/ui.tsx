import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useMchan } from './context.js';

/** Botón común. variant: primary (acción principal), secondary, ghost, danger */
export function Button({ variant = 'secondary', block, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; block?: boolean }) {
  return <button type="button" className={`mc-btn mc-btn--${variant} ${block ? 'mc-btn--block' : ''} ${className}`} {...rest} />;
}

/** Avatar redondo con emoji o inicial. `badge`: insignia que luce el jugador, en la esquina */
export function Avatar({ value, size = 40, badge }: { value: string; size?: number; badge?: { icon: string; label: string } }) {
  if (badge) {
    const s = Math.max(16, Math.round(size * 0.45));
    return (
      <span className="mc-avatar-wrap">
        <Avatar value={value} size={size} />
        <span className="mc-avatar__badge" style={{ width: s, height: s, fontSize: s * 0.65 }} role="img" aria-label={badge.label} title={badge.label}>
          {badge.icon}
        </span>
      </span>
    );
  }
  return (
    <span className="mc-avatar" style={{ width: size, height: size, fontSize: size * 0.55 }} aria-hidden>
      {value}
    </span>
  );
}

/** Logo de la marca (SVG incrustado en el core) */
export function BrandLogo({ horizontal = true, className = '' }: { horizontal?: boolean; className?: string }) {
  const { brand } = useMchan();
  return (
    <span
      className={`mc-logo ${className}`}
      role="img"
      aria-label={brand.name}
      // SVG propio del paquete de marca, generado en el build del core
      dangerouslySetInnerHTML={{ __html: horizontal ? brand.logoHorizontalSvg : brand.logoSvg }}
    />
  );
}

/** Hoja que sube desde abajo (ajustes, reglas, ranking, logros). En escritorio se ve centrada */
export function BottomSheet({ open, title, onClose, children }: { open: boolean; title: string; onClose(): void; children: ReactNode }) {
  const { t } = useMchan();
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="mc-sheet-backdrop" onClick={onClose}>
      <section className="mc-sheet" role="dialog" aria-modal="true" aria-labelledby={id} onClick={(e) => e.stopPropagation()}>
        <span className="mc-sheet__grip" aria-hidden />
        <header className="mc-sheet__head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="mc-icon-btn" onClick={onClose} aria-label={t('shell.close')}>
            ✕
          </button>
        </header>
        <div className="mc-sheet__body">{children}</div>
      </section>
    </div>
  );
}

/** Pestañas sencillas */
export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange(v: T): void }) {
  return (
    <div className="mc-tabs" role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} className="mc-tab" onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
