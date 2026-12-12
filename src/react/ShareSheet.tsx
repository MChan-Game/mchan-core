import { useEffect, useMemo, useState } from 'react';
import { renderShareCard, shareFile, type ShareCard } from '../share/card.js';
import { useMchan } from './context.js';
import { BottomSheet, Button } from './ui.js';

/** Vista previa de la imagen para redes, con «Compartir» (si el móvil deja) y «Guardar imagen» */
export function ShareSheet({ open, onClose, card, text }: { open: boolean; onClose(): void; card: Omit<ShareCard, 'brand' | 'gameName' | 'gameIcon' | 'challenge'>; text?: string }) {
  const { t, brand, manifest, gameName } = useMchan();
  const [image, setImage] = useState<string | null>();
  const key = JSON.stringify(card);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setImage(undefined);
    void renderShareCard({ ...(JSON.parse(key) as typeof card), brand, gameName, gameIcon: manifest.icon, challenge: t('share.challenge') }).then((i) => alive && setImage(i));
    return () => {
      alive = false;
    };
  }, [open, key, brand, gameName, manifest.icon, t]);

  const name = `${manifest.id}.jpg`;
  const message = [text, brand.website].filter(Boolean).join(' · ');
  const data = useMemo(() => {
    const full: ShareData = image ? { files: [shareFile(image, name)], text: message } : { title: gameName, text: message };
    // Sin https (a bordo) el navegador no tiene `share`: queda guardar la imagen
    return 'share' in navigator && (!image || navigator.canShare?.(full)) ? full : null;
  }, [image, name, message, gameName]);

  return (
    <BottomSheet open={open} title={t('results.share')} onClose={onClose}>
      <div className="mc-share">
        {image === undefined && <p className="mc-muted mc-center">{t('common.loading')}</p>}
        {image === null && <p className="mc-center">{text}</p>}
        {image && <img className="mc-share__img" src={image} alt={[card.alias, card.headline, card.value, gameName].filter(Boolean).join(' · ')} />}
        {data && image !== undefined && (
          <Button variant="primary" block onClick={() => void navigator.share(data).catch(() => undefined)}>
            📤 {t('share.send')}
          </Button>
        )}
        {image && (
          <>
            <a className={`mc-btn mc-btn--${data ? 'secondary' : 'primary'} mc-btn--block`} href={image} download={name}>
              💾 {t('share.save')}
            </a>
            <p className="mc-small mc-muted mc-center">{t('share.hint')}</p>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
