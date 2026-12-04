import { useEffect, useState } from 'react';

/** Aviso común (logro desbloqueado, invitación, error…) */
export interface Toast {
  id: number;
  text: string;
  icon?: string;
  kind?: 'info' | 'success' | 'error';
}

let nextId = 1;
let items: Toast[] = [];
const listeners = new Set<(t: Toast[]) => void>();
const emit = () => listeners.forEach((l) => l(items));

/** Muestra un aviso con el estilo común; desaparece solo a los `ms` milisegundos */
export function toast(text: string, opts: { icon?: string; kind?: Toast['kind']; ms?: number } = {}) {
  const t: Toast = { id: nextId++, text, icon: opts.icon, kind: opts.kind ?? 'info' };
  items = [...items, t].slice(-3);
  emit();
  setTimeout(() => {
    items = items.filter((i) => i.id !== t.id);
    emit();
  }, opts.ms ?? 3500);
  return t.id;
}

/** Pila de avisos; la pinta GameShell debajo de la cabecera (no hace falta ponerla a mano) */
export function Toaster() {
  const [list, setList] = useState<Toast[]>(items);
  useEffect(() => {
    listeners.add(setList);
    return () => void listeners.delete(setList);
  }, []);
  return (
    <div className="mc-toaster" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`mc-toast mc-toast--${t.kind} mc-pop`}>
          {t.icon && <span className="mc-toast__icon">{t.icon}</span>}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
