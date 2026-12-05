// Código QR en SVG (sin colores fijos: usa currentColor sobre fondo de marca)
import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

/** Matriz de módulos del QR (true = oscuro) */
export function qrMatrix(text: string): boolean[][] {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

/** QR escalable; el tamaño lo da el contenedor (`.mc-qr`) */
export function QrCode({ value, label }: { value: string; label?: string }) {
  const { path, size } = useMemo(() => {
    const m = qrMatrix(value);
    let d = '';
    m.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x + 2} ${y + 2}h1v1h-1z`)));
    return { path: d, size: m.length + 4 };
  }, [value]);
  return (
    <svg className="mc-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? value} shapeRendering="crispEdges">
      <rect width={size} height={size} className="mc-qr__bg" />
      <path d={path} className="mc-qr__fg" />
    </svg>
  );
}
