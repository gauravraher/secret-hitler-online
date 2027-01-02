// Shown while the free hosting starts the site again after a quiet time.
import { useEffect, useState } from 'preact/hooks';
import { t } from './i18n.ts';
import { Face } from './ui.tsx';

const SLOW_MS = 2500;
/** Most starts are over by then. The bar slows down instead of reaching the end. */
const USUAL_S = 50;

/** True once we have been without a connection for longer than a normal start. */
export function useSlowStart(isDown: boolean): boolean {
  const [isSlow, setSlow] = useState(false);
  useEffect(() => {
    if (!isDown) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, [isDown]);
  return isSlow;
}

export function WakingUp({ onBack }: { onBack?: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const isOffline = !navigator.onLine;
  const done = 1 - Math.exp((-2 * seconds) / USUAL_S);
  return (
    <main class="pg in centered middle">
      <div class="napping">
        <Face face={0} size={130} />
        <span class="d" aria-hidden="true">
          z z z
        </span>
      </div>
      <h1>{isOffline ? t('You are offline') : t('Waking up the weasels')}</h1>
      <p>
        {isOffline
          ? t('Check your internet connection. We keep trying.')
          : t('The site takes a nap when nobody is playing. This can take up to a minute, and then you go straight in.')}
      </p>
      {!isOffline && (
        <div class="waking-bar" role="progressbar" aria-label={t('Waking up the site…')}>
          <div style={{ width: `${done * 100}%` }} />
        </div>
      )}
      {onBack && (
        <button class="b q" onClick={onBack}>
          {t('Back')}
        </button>
      )}
    </main>
  );
}
